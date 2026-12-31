import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const service = await readFile(new URL('../src/services/todoService.js', import.meta.url), 'utf8');
const workspace = await readFile(new URL('../src/routes/Home.jsx', import.meta.url), 'utf8');
const firebaseConfig = JSON.parse(await readFile(new URL('../../firebase.json', import.meta.url), 'utf8'));
const firebaseRc = JSON.parse(await readFile(new URL('../../.firebaserc', import.meta.url), 'utf8'));
const packageJson = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
const lockfile = JSON.parse(await readFile(new URL('../../package-lock.json', import.meta.url), 'utf8'));
const reminderScript = await readFile(new URL('../../email-reminders/Code.gs', import.meta.url), 'utf8');

test('task service validates input objects and Firestore document IDs', () => {
  assert.match(service, /function requireTaskId\(id\)/);
  assert.match(service, /taskId\.includes\('\/'\)/);
  assert.match(service, /function validateTaskInput\(input/);
  assert.match(service, /Array\.isArray\(input\)/);
});

test('dashboard query paths remain bounded', () => {
  assert.match(service, /getCountFromServer\(query\(/);
  assert.match(service, /orderBy\('completedAt', 'desc'\)/);
  assert.match(service, /firestoreLimit\(count\)/);
});

test('workspace maps internal Firestore errors to safe user-facing messages', () => {
  assert.match(workspace, /SERVICE_ERROR_MESSAGES/);
  assert.match(workspace, /Something went wrong\. Please try again\./);
  assert.doesNotMatch(workspace, /return error\?\.message \|\|/);
});

test('both approved Hosting sites are configured and the preferred target is mapped', () => {
  assert.ok(Array.isArray(firebaseConfig.hosting));
  assert.ok(firebaseConfig.hosting.some((site) => site.site === 'tiny-tasks-production'));
  assert.ok(firebaseConfig.hosting.some((site) => site.target === 'tinytasks'));
  assert.ok(firebaseRc.targets['tiny-tasks-production'].hosting.tinytasks.includes('tinytasks'));
});

test('release metadata and email links point to the preferred site', () => {
  assert.equal(packageJson.version, '2.3.23.10');
  assert.equal(lockfile.version, packageJson.version);
  assert.equal(lockfile.packages.frontend.version, packageJson.version);
  assert.match(reminderScript, /APP_URL: 'https:\/\/tinytasks\.web\.app\/'/);
});

test('task email reminders require a timestamped explicit opt-in', () => {
  assert.match(reminderScript, /profile\.emailRemindersEnabled !== true/);
  assert.match(reminderScript, /!profile\.emailRemindersConsentAt/);
});


test('profile save attempts a Firestore rollback if the Firebase Auth name update fails', async () => {
  const auth = await readFile(new URL('../src/auth/AuthContext.jsx', import.meta.url), 'utf8');
  assert.match(auth, /const previousProfile = profileSnapshot\.data\(\)/);
  assert.match(auth, /function profileSaveError\(error\)/);
  assert.match(auth, /catch \(authError\)/);
  assert.match(auth, /await updateDoc\(profileRef, \{/);
  assert.match(auth, /Unable to restore the profile after an authentication update failed/);
});

test('sign-out keeps the local user state until Firebase confirms sign-out', async () => {
  const auth = await readFile(new URL('../src/auth/AuthContext.jsx', import.meta.url), 'utf8');
  assert.match(auth, /await signOut\(firebaseAuth\);\s*setUser\(null\);/);
});

test('default deployment command targets only preferred Hosting and cannot deploy Firestore rules', () => {
  assert.equal(packageJson.scripts.deploy, 'npm run deploy:hosting');
  assert.match(packageJson.scripts['deploy:hosting'], /--only hosting:tinytasks/);
  assert.doesNotMatch(packageJson.scripts['deploy:hosting'], /firestore:(rules|indexes)/);
});


test('Firebase auth restoration ignores stale asynchronous callbacks after newer auth events', async () => {
  const auth = await readFile(new URL('../src/auth/AuthContext.jsx', import.meta.url), 'utf8');
  const restorationHandler = auth.slice(auth.indexOf('onAuthStateChanged('), auth.indexOf('const register ='));
  assert.match(restorationHandler, /const revision = authRevision\.begin\(\)/);
  assert.match(restorationHandler, /authRevision\.isCurrent\(revision\)/);
  assert.match(restorationHandler, /ensureUserProfile\(firebaseUser, isCurrent\)/);
  assert.match(restorationHandler, /if \(!isCurrent\(\)\) return/);
  assert.match(restorationHandler, /authRevision\.invalidate\(\)/);
});
