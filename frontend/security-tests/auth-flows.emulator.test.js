import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  applyActionCode,
  connectAuthEmulator,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  verifyPasswordResetCode,
} from 'firebase/auth';

const projectId = 'demo-tiny-tasks';
const apiKey = 'demo-api-key';
const email = `tiny-tasks-auth-${randomUUID()}@example.test`;
const originalPassword = 'TinyTasks!Original2026';
const replacementPassword = 'TinyTasks!Reset2026';
let app;
let auth;
let createdUser;

before(() => {
  app = initializeApp({
    apiKey,
    authDomain: `${projectId}.firebaseapp.com`,
    projectId,
    appId: '1:123456789:web:auth-flow-test',
  }, 'tiny-tasks-auth-flow-emulator-test');
  auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
});

after(async () => {
  try {
    if (auth?.currentUser) await deleteUser(auth.currentUser);
  } catch {
    // The test user may already have been deleted by emulator cleanup.
  }
  try {
    if (auth) await signOut(auth);
  } catch {
    // Ignore cleanup-only auth state errors.
  }
  if (app) await deleteApp(app);
});

async function latestActionCode(targetEmail, requestType) {
  const response = await fetch(
    `http://127.0.0.1:9099/emulator/v1/projects/${projectId}/oobCodes`,
  );
  assert.equal(response.ok, true, 'Auth Emulator must expose its out-of-band action-code endpoint.');
  const body = await response.json();
  const matches = (body.oobCodes || []).filter(
    (entry) => entry.email === targetEmail && entry.requestType === requestType,
  );
  assert.ok(matches.length > 0, `Expected an Auth Emulator ${requestType} code for ${targetEmail}.`);
  return matches[matches.length - 1].oobCode;
}

test('email signup, verification action, and verified sign-in work end to end', async () => {
  const credential = await createUserWithEmailAndPassword(auth, email, originalPassword);
  createdUser = credential.user;
  assert.equal(createdUser.emailVerified, false);

  await sendEmailVerification(createdUser, {
    url: 'http://localhost:5173/verify-email?completed=1',
    handleCodeInApp: false,
  });

  const verificationCode = await latestActionCode(email, 'VERIFY_EMAIL');
  await applyActionCode(auth, verificationCode);
  await reload(createdUser);
  assert.equal(createdUser.emailVerified, true);

  await signOut(auth);
  const signedIn = await signInWithEmailAndPassword(auth, email, originalPassword);
  assert.equal(signedIn.user.email, email);
  assert.equal(signedIn.user.emailVerified, true);
});

test('forgot-password action validates, changes the password, and accepts the new password', async () => {
  await signOut(auth);
  await sendPasswordResetEmail(auth, email, {
    url: 'http://localhost:5173/reset-password?completed=1',
    handleCodeInApp: false,
  });

  const resetCode = await latestActionCode(email, 'PASSWORD_RESET');
  assert.equal(await verifyPasswordResetCode(auth, resetCode), email);
  await confirmPasswordReset(auth, resetCode, replacementPassword);

  await assert.rejects(
    signInWithEmailAndPassword(auth, email, originalPassword),
    (error) => Boolean(error?.code),
    'The previous password must no longer authenticate after a successful reset.',
  );

  const signedIn = await signInWithEmailAndPassword(auth, email, replacementPassword);
  assert.equal(signedIn.user.email, email);
  assert.equal(signedIn.user.emailVerified, true);
});
