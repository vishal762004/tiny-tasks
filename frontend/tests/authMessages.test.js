import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  invalidCredentialsMessage,
  missingAccountMessage,
  passwordResetSentMessage,
  verificationResentMessage,
  verificationSentMessage,
} from '../src/auth/authMessages.js';

const authContextSource = await readFile(new URL('../src/auth/AuthContext.jsx', import.meta.url), 'utf8');
const authMessagesSource = await readFile(new URL('../src/auth/authMessages.js', import.meta.url), 'utf8');
const authPageSource = await readFile(new URL('../src/routes/AuthPage.jsx', import.meta.url), 'utf8');

test('emulator verification message does not falsely claim that Gmail was sent an email', () => {
  const message = verificationSentMessage('test@example.com', true);
  assert.match(message, /does not send email/i);
  assert.match(message, /npm run emulators/);
  assert.match(message, /To verify the email address test@example.com/);
  assert.doesNotMatch(message, /we sent a verification link/i);
});

test('production verification message tells the user to check inbox and spam', () => {
  const message = verificationSentMessage('test@example.com', false);
  assert.equal(message, 'Check your inbox for a verification link.');
  assert.doesNotMatch(message, /Firebase|request/i);
});

test('emulator resend and password-reset messages point to the Auth Emulator terminal', () => {
  const verification = verificationResentMessage('test@example.com', true);
  const reset = passwordResetSentMessage('test@example.com', true);
  assert.match(verification, /no email was sent/i);
  assert.match(verification, /npm run emulators/);
  assert.match(reset, /no email was sent/i);
  assert.match(reset, /mode=resetPassword|resetPassword/i);
  assert.match(reset, /newPassword=YOUR_NEW_PASSWORD/);
});

test('production password-reset confirmation uses the approved concise wording', () => {
  assert.equal(passwordResetSentMessage('person@example.com', false), 'Check your inbox for password-reset instructions. If you do not see the email, check your Spam or Junk folder.');
  assert.match(authContextSource, /Check your inbox for password-reset instructions\./);
  assert.doesNotMatch(authMessagesSource, /Firebase accepted a password-reset email request/);
});


test('missing local accounts explain emulator separation and saved data', () => {
  const message = missingAccountMessage(true);
  assert.match(message, /local test emulator/i);
  assert.match(message, /production accounts/i);
  assert.match(invalidCredentialsMessage(true), /local test account/i);
  assert.equal(missingAccountMessage(false), 'Your email or password is incorrect.');
  assert.equal(invalidCredentialsMessage(false), 'Your email or password is incorrect.');
});

test('AuthContext maps missing-account and credential errors to environment-aware messages', () => {
  assert.match(authContextSource, /'auth\/user-not-found': missingAccountMessage\(usingFirebaseEmulators\)/);
  assert.match(authContextSource, /'auth\/invalid-credential': invalidCredentialsMessage\(usingFirebaseEmulators\)/);
  assert.match(authContextSource, /verificationSentMessage\(cleanEmail, usingFirebaseEmulators\)/);
  assert.match(authContextSource, /verificationResentMessage\(currentUser\.email, usingFirebaseEmulators\)/);
  assert.match(authContextSource, /passwordResetSentMessage\(cleanEmail, usingFirebaseEmulators\)/);
});

test('local auth UI hides mock Google sign-in while production keeps real Google OAuth', () => {
  assert.match(authPageSource, /mode === 'login' && !emulatorMode/);
  assert.match(authPageSource, />Continue with Google<\/button>/);
  assert.doesNotMatch(authPageSource, /Simulate Google sign-in \(local\)/);
  assert.doesNotMatch(authPageSource, /Local testing mode/);
});


test('verification route does not claim an account is verified when no Firebase session is present', () => {
  assert.match(authContextSource, /verified: false,\s*needsSignIn: true/);
  assert.match(authContextSource, /Sign in with that email address so we can refresh and confirm its verified status/);
});

test('Auth email links use Firebase hosted web action flow and an app continue URL', () => {
  assert.match(authContextSource, /url: new URL\(path, window\.location\.origin\)\.toString\(\)/);
  assert.match(authContextSource, /handleCodeInApp: false/);
  assert.doesNotMatch(authContextSource, /custom\s+\/auth\/action\s+handler/i);
});

test('production Firebase mode can be run locally without connecting to emulators', async () => {
  const rootPackage = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  const frontendPackage = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const template = await readFile(new URL('../.env.production.example', import.meta.url), 'utf8');
  assert.match(rootPackage.scripts['dev:firebase'], /check:production-env.*dev:firebase --workspace=frontend/);
  assert.match(frontendPackage.scripts['dev:firebase'], /vite --mode production/);
  for (const key of ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID', 'VITE_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_MESSAGING_SENDER_ID', 'VITE_USE_FIREBASE_EMULATORS']) {
    assert.match(template, new RegExp(`^${key}=`, 'm'));
  }
  assert.match(template, /^VITE_FIREBASE_PROJECT_ID=tiny-tasks-production$/m);
  assert.match(template, /^VITE_USE_FIREBASE_EMULATORS=false$/m);
});

test('public sign-in card does not advertise emulator-only testing controls or banner', () => {
  assert.doesNotMatch(authPageSource, /Local testing mode/);
  assert.doesNotMatch(authPageSource, /Simulate Google sign-in/);
});


test('production preflight and deploy scripts refuse missing or emulator configuration', async () => {
  const checker = await readFile(new URL('../../scripts/check-production-env.cjs', import.meta.url), 'utf8');
  const rootPackage = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.match(checker, /VITE_FIREBASE_PROJECT_ID !== 'tiny-tasks-production'/);
  assert.match(checker, /VITE_USE_FIREBASE_EMULATORS/);
  assert.equal(rootPackage.scripts.deploy, 'npm run deploy:hosting');
  assert.match(rootPackage.scripts['deploy:hosting'], /check:production-env/);
  assert.match(rootPackage.scripts['deploy:hosting'], /--only hosting:tinytasks/);
  assert.match(rootPackage.scripts['dev:firebase'], /check:production-env/);
});

test('internal Firebase auth errors receive actionable guidance', () => {
  assert.match(authContextSource, /'auth\/internal-error': 'Firebase Authentication could not complete the request/);
  assert.match(authContextSource, /result\.cause = error/);
});

test('Google sign-in falls back to redirect when the browser blocks the popup', async () => {
  const googleSource = await readFile(new URL('../src/auth/googleSignIn.js', import.meta.url), 'utf8');
  assert.match(googleSource, /signInWithRedirect/);
  assert.match(googleSource, /error\?\.code === 'auth\/popup-blocked'/);
});

test('sign-in screen avoids redundant marketing copy', () => {
  assert.doesNotMatch(authPageSource, /A calmer place to get things done/);
  assert.doesNotMatch(authPageSource, /Sign in to return to your personal workspace/);
});

test('registration accepts passwords from eight characters and profile editing is limited to name and picture', async () => {
  assert.match(authContextSource, /length < 8/);
  assert.match(authPageSource, /minLength=\{8\}/);
  assert.match(authPageSource, /Use at least 8 characters/);
  const homeSource = await readFile(new URL('../src/routes/Home.jsx', import.meta.url), 'utf8');
  const profileSource = await readFile(new URL('../src/components/ProfileEditor.jsx', import.meta.url), 'utf8');
  assert.match(homeSource, /Edit profile/);
  assert.match(profileSource, /Add picture/);
  assert.match(profileSource, /Name/);
  assert.doesNotMatch(profileSource, /email|password/i);
});
