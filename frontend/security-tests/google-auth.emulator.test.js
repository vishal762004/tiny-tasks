import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signOut } from 'firebase/auth';
import { signInWithGoogle } from '../src/auth/googleSignIn.js';

const projectId = 'demo-tiny-tasks';
let app;
let auth;

before(() => {
  app = initializeApp({
    apiKey: 'demo-api-key',
    authDomain: `${projectId}.firebaseapp.com`,
    projectId,
    appId: '1:123456789:web:emulator-test',
  }, 'tiny-tasks-google-auth-emulator-test');
  auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
});

after(async () => {
  if (auth?.currentUser) await signOut(auth);
  if (app) await deleteApp(app);
});

test('local Google sign-in creates a verified Google-provider test identity', async () => {
  const result = await signInWithGoogle(auth, { useEmulator: true });

  assert.equal(result.user.email, 'google-emulator-user@example.com');
  assert.equal(result.user.emailVerified, true);
  assert.ok(result.user.providerData.some((provider) => provider.providerId === 'google.com'));
});
