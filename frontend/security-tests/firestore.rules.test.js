import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  getDoc,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const projectId = 'demo-tiny-tasks';
const firestoreRules = await readFile(resolve(currentDirectory, '../../firestore.rules'), 'utf8');
let testEnvironment;

before(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: firestoreRules,
    },
  });
});

after(async () => {
  await testEnvironment?.cleanup();
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
});

function verifiedContext(uid = 'alice', email = `${uid}@example.com`) {
  return testEnvironment.authenticatedContext(uid, {
    email,
    email_verified: true,
  });
}

function unverifiedContext(uid = 'alice', email = `${uid}@example.com`) {
  return testEnvironment.authenticatedContext(uid, {
    email,
    email_verified: false,
  });
}

function taskDocument(overrides = {}) {
  const now = Timestamp.now();
  return {
    title: 'Prepare release checklist',
    description: 'Review the final release',
    priority: 'high',
    dueDate: '2027-01-15',
    dueTime: '09:30',
    completed: false,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function profileDocument(uid = 'alice', email = `${uid}@example.com`, overrides = {}) {
  const now = Timestamp.now();
  return {
    uid,
    displayName: 'Tiny Tasks User',
    email,
    photoURL: '',
    avatarData: '',
    emailRemindersEnabled: false,
    authCreatedAt: now,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function activityDocument(overrides = {}) {
  return {
    taskId: 'task-1',
    action: 'created',
    title: 'Prepare release checklist',
    createdAt: Timestamp.now(),
    ...overrides,
  };
}

async function seedDocument(path, data) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), data);
  });
}

test('unauthenticated users cannot read or write user documents', async () => {
  await seedDocument('users/alice/tasks/task-1', taskDocument());
  const db = testEnvironment.unauthenticatedContext().firestore();
  const taskRef = doc(db, 'users/alice/tasks/task-1');

  await assertFails(getDoc(taskRef));
  await assertFails(setDoc(doc(db, 'users/alice/tasks/new-task'), taskDocument()));
  await assertFails(deleteDoc(taskRef));
});

test('signed-in users with unverified email cannot read or write tasks or profiles', async () => {
  await seedDocument('users/alice/tasks/task-1', taskDocument());
  const db = unverifiedContext().firestore();

  await assertFails(getDoc(doc(db, 'users/alice/tasks/task-1')));
  await assertFails(setDoc(doc(db, 'users/alice/tasks/new-task'), taskDocument()));
  await assertFails(setDoc(doc(db, 'users/alice'), profileDocument()));
});

test('verified users can queue only their own sign-in notification events', async () => {
  const db = verifiedContext('alice', 'alice@example.com').firestore();
  const eventRef = doc(db, 'users/alice/loginEvents/login-1');
  await assertSucceeds(setDoc(eventRef, { createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db, 'users/alice/loginEvents/fake-time'), { createdAt: Timestamp.now() }));
  await assertFails(getDoc(eventRef));
  await assertFails(updateDoc(eventRef, { createdAt: Timestamp.now() }));
  await assertFails(deleteDoc(eventRef));
  await assertFails(setDoc(doc(db, 'users/bob/loginEvents/forged'), { createdAt: Timestamp.now() }));
  await assertFails(setDoc(doc(db, 'users/alice/loginEvents/invalid'), { createdAt: Timestamp.now(), email: 'alice@example.com' }));
});

test('verified users can create, read, update, and delete their own valid tasks', async () => {
  const db = verifiedContext().firestore();
  const taskRef = doc(db, 'users/alice/tasks/task-1');

  await assertSucceeds(setDoc(taskRef, taskDocument()));
  await assertSucceeds(getDoc(taskRef));
  await assertSucceeds(updateDoc(taskRef, {
    priority: 'very-important',
    updatedAt: Timestamp.now(),
  }));
  await assertSucceeds(deleteDoc(taskRef));
});

test('a user cannot read, create, update, or delete another user tasks', async () => {
  await seedDocument('users/bob/tasks/task-1', taskDocument());
  const aliceDb = verifiedContext('alice').firestore();
  const bobsTask = doc(aliceDb, 'users/bob/tasks/task-1');

  await assertFails(getDoc(bobsTask));
  await assertFails(updateDoc(bobsTask, { title: 'Tampered', updatedAt: Timestamp.now() }));
  await assertFails(deleteDoc(bobsTask));
  await assertFails(setDoc(doc(aliceDb, 'users/bob/tasks/forged-task'), taskDocument()));
});

test('a user cannot read or change another user profile or activity', async () => {
  await seedDocument('users/bob', profileDocument('bob', 'bob@example.com'));
  await seedDocument('users/bob/activity/activity-1', activityDocument());
  const aliceDb = verifiedContext('alice').firestore();

  await assertFails(getDoc(doc(aliceDb, 'users/bob')));
  await assertFails(updateDoc(doc(aliceDb, 'users/bob'), {
    displayName: 'Hijacked',
    updatedAt: Timestamp.now(),
  }));
  await assertFails(getDoc(doc(aliceDb, 'users/bob/activity/activity-1')));
  await assertFails(setDoc(doc(aliceDb, 'users/bob/activity/forged'), activityDocument()));
});

test('verified users can create only a profile whose UID and email match their auth token', async () => {
  const db = verifiedContext('alice', 'alice@example.com').firestore();

  await assertSucceeds(setDoc(doc(db, 'users/alice'), profileDocument('alice', 'alice@example.com')));
  await assertFails(setDoc(doc(db, 'users/bob'), profileDocument('bob', 'bob@example.com')));
  await assertFails(setDoc(doc(db, 'users/alice'), profileDocument('alice', 'other@example.com')));
});

test('email reminders require explicit opt-in with a consent timestamp', async () => {
  const db = verifiedContext('alice', 'alice@example.com').firestore();
  const profileRef = doc(db, 'users/alice');

  await assertSucceeds(setDoc(profileRef, profileDocument('alice', 'alice@example.com')));
  await assertSucceeds(updateDoc(profileRef, {
    emailRemindersEnabled: true,
    emailRemindersConsentAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  }));
  await assertFails(updateDoc(profileRef, {
    emailRemindersEnabled: true,
    emailRemindersConsentAt: deleteField(),
    updatedAt: Timestamp.now(),
  }));
  await assertSucceeds(updateDoc(profileRef, {
    emailRemindersEnabled: false,
    emailRemindersConsentAt: deleteField(),
    updatedAt: Timestamp.now(),
  }));
});


test('legacy profiles with missing optional display fields can update reminder consent', async () => {
  const legacyProfile = profileDocument();
  delete legacyProfile.displayName;
  delete legacyProfile.photoURL;
  delete legacyProfile.avatarData;
  delete legacyProfile.emailRemindersEnabled;
  delete legacyProfile.uid;
  delete legacyProfile.email;

  await seedDocument('users/alice', legacyProfile);
  const db = verifiedContext().firestore();
  const profileRef = doc(db, 'users/alice');

  await assertSucceeds(updateDoc(profileRef, {
    emailRemindersEnabled: true,
    emailRemindersConsentAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }));

  await assertSucceeds(updateDoc(profileRef, {
    emailRemindersEnabled: false,
    emailRemindersConsentAt: deleteField(),
    updatedAt: serverTimestamp(),
  }));

  await assertFails(updateDoc(profileRef, {
    uid: 'another-user',
    updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(profileRef, {
    email: 'another@example.com',
    updatedAt: serverTimestamp(),
  }));
});

test('profile fields are validated when changed, not merely because legacy values exist', async () => {
  const legacyProfile = profileDocument();
  legacyProfile.photoURL = null;
  legacyProfile.displayName = null;
  await seedDocument('users/alice', legacyProfile);

  const db = verifiedContext().firestore();
  const profileRef = doc(db, 'users/alice');

  await assertSucceeds(updateDoc(profileRef, {
    emailRemindersEnabled: false,
    updatedAt: serverTimestamp(),
  }));

  await assertFails(updateDoc(profileRef, {
    displayName: 'x'.repeat(81),
    updatedAt: serverTimestamp(),
  }));
});

test('profile updates cannot change UID, email, add privileged fields, or delete the profile', async () => {
  await seedDocument('users/alice', profileDocument());
  const db = verifiedContext().firestore();
  const profileRef = doc(db, 'users/alice');

  await assertSucceeds(updateDoc(profileRef, {
    displayName: 'Alice',
    emailRemindersEnabled: false,
    updatedAt: Timestamp.now(),
  }));
  await assertSucceeds(updateDoc(profileRef, {
    avatarData: 'data:image/jpeg;base64,ZmFrZQ==',
    updatedAt: Timestamp.now(),
  }));
  await assertFails(updateDoc(profileRef, {
    avatarData: 'x'.repeat(350001),
    updatedAt: Timestamp.now(),
  }));
  await assertFails(updateDoc(profileRef, { uid: 'bob', updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(profileRef, { email: 'bob@example.com', updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(profileRef, { authCreatedAt: Timestamp.now(), updatedAt: Timestamp.now() }));
  await assertFails(updateDoc(profileRef, { role: 'admin', updatedAt: Timestamp.now() }));
  await assertFails(deleteDoc(profileRef));
});

test('task validation rejects invalid priorities, oversized fields, invalid times, and extra fields', async () => {
  const db = verifiedContext().firestore();
  const rejectedDocuments = [
    taskDocument({ priority: 'urgent' }),
    taskDocument({ title: '' }),
    taskDocument({ title: 'x'.repeat(161) }),
    taskDocument({ description: 'x'.repeat(301) }),
    taskDocument({ dueTime: '24:00' }),
    taskDocument({ dueTime: '9:30' }),
    taskDocument({ dueDate: '2026-1-5' }),
    (() => { const task = taskDocument(); delete task.description; return task; })(),
    taskDocument({ unexpectedAdminField: true }),
    taskDocument({ completed: true, completedAt: null }),
    taskDocument({ completed: false, completedAt: Timestamp.now() }),
  ];

  for (const [index, invalidTask] of rejectedDocuments.entries()) {
    await assertFails(setDoc(doc(db, 'users/alice/tasks/invalid-' + index), invalidTask));
  }
});

test('task updates cannot rewrite the original createdAt timestamp', async () => {
  await seedDocument('users/alice/tasks/task-1', taskDocument());
  const db = verifiedContext().firestore();
  const taskRef = doc(db, 'users/alice/tasks/task-1');

  await assertFails(updateDoc(taskRef, {
    createdAt: Timestamp.fromMillis(0),
    updatedAt: Timestamp.now(),
  }));
});

test('verified users can append valid activity but cannot edit or delete activity history', async () => {
  const db = verifiedContext().firestore();
  const activityRef = doc(db, 'users/alice/activity/activity-1');

  await assertSucceeds(setDoc(activityRef, activityDocument()));
  await assertFails(updateDoc(activityRef, { title: 'Forged history' }));
  await assertFails(deleteDoc(activityRef));
});

test('activity validation rejects unknown actions, oversized titles, and extra fields', async () => {
  const db = verifiedContext().firestore();
  const invalidActivity = [
    activityDocument({ action: 'admin-login' }),
    activityDocument({ title: 'x'.repeat(161) }),
    activityDocument({ privileged: true }),
  ];

  for (const [index, activity] of invalidActivity.entries()) {
    await assertFails(setDoc(doc(db, 'users/alice/activity/invalid-' + index), activity));
  }
});

test('paths outside the explicit user profile, task, and activity rules are denied', async () => {
  const db = verifiedContext().firestore();

  await assertFails(setDoc(doc(db, 'admin/alice'), { role: 'admin' }));
  await assertFails(setDoc(doc(db, 'users/alice/reminderState/state-1'), { sent: true }));
  await assertFails(setDoc(doc(db, 'users/alice/private/secrets'), { value: 'no access' }));
});

test('verified users can load dashboard task-count aggregations for their own tasks', async () => {
  await seedDocument('users/alice/tasks/open-task', taskDocument({ dueDate: '2026-01-01' }));
  await seedDocument('users/alice/tasks/completed-task', taskDocument({
    completed: true,
    completedAt: Timestamp.now(),
  }));
  const db = verifiedContext().firestore();
  const tasks = collection(db, 'users/alice/tasks');
  const [total, completed, overdue] = await Promise.all([
    getCountFromServer(tasks),
    getCountFromServer(query(tasks, where('completed', '==', true))),
    getCountFromServer(query(
      tasks,
      where('completed', '==', false),
      where('dueDate', '<', '2026-01-02'),
    )),
  ]);

  assert.equal(total.data().count, 2);
  assert.equal(completed.data().count, 1);
  assert.equal(overdue.data().count, 1);
});

test('verified users can complete and reopen their own tasks with matching activity events', async () => {
  await seedDocument('users/alice/tasks/task-transition', taskDocument());
  const db = verifiedContext().firestore();
  const taskRef = doc(db, 'users/alice/tasks/task-transition');
  const completedActivityRef = doc(db, 'users/alice/activity/completed-transition');
  const reopenedActivityRef = doc(db, 'users/alice/activity/reopened-transition');

  await assertSucceeds(runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(taskRef);
    assert.equal(snapshot.data().completed, false);
    transaction.update(taskRef, { completed: true, completedAt: serverTimestamp(), updatedAt: serverTimestamp() });
    transaction.set(completedActivityRef, activityDocument({ action: 'completed', createdAt: serverTimestamp() }));
  }));

  const completedSnapshot = await getDoc(taskRef);
  assert.equal(completedSnapshot.data().completed, true);
  assert.ok(completedSnapshot.data().completedAt instanceof Timestamp);

  await assertSucceeds(runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(taskRef);
    assert.equal(snapshot.data().completed, true);
    transaction.update(taskRef, { completed: false, completedAt: null, updatedAt: serverTimestamp() });
    transaction.set(reopenedActivityRef, activityDocument({ action: 'reopened', createdAt: serverTimestamp() }));
  }));

  const reopenedSnapshot = await getDoc(taskRef);
  assert.equal(reopenedSnapshot.data().completed, false);
  assert.equal(reopenedSnapshot.data().completedAt, null);
  assert.equal((await getDoc(completedActivityRef)).exists(), true);
  assert.equal((await getDoc(reopenedActivityRef)).exists(), true);
});


test('verified users can clear completed tasks while recording deletion activity', async () => {
  await seedDocument('users/alice/tasks/finished-to-clear', taskDocument({
    completed: true,
    completedAt: Timestamp.now(),
  }));
  const db = verifiedContext().firestore();
  const taskRef = doc(db, 'users/alice/tasks/finished-to-clear');
  const activityRef = doc(db, 'users/alice/activity/finished-cleared');
  const batch = writeBatch(db);

  batch.delete(taskRef);
  batch.set(activityRef, activityDocument({ action: 'deleted', createdAt: serverTimestamp() }));
  await assertSucceeds(batch.commit());

  assert.equal((await getDoc(taskRef)).exists(), false);
  assert.equal((await getDoc(activityRef)).exists(), true);
});
