import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const service = await readFile(new URL('../src/services/reminderSettings.js', import.meta.url), 'utf8');
const auth = await readFile(new URL('../src/auth/AuthContext.jsx', import.meta.url), 'utf8');
const home = await readFile(new URL('../src/routes/Home.jsx', import.meta.url), 'utf8');
const rules = await readFile(new URL('../../firestore.rules', import.meta.url), 'utf8');
const script = await readFile(new URL('../../email-reminders/Code.gs', import.meta.url), 'utf8');

test('new accounts start with task email reminders disabled', () => {
  assert.match(auth, /emailRemindersEnabled: false/);
});

test('legacy default-ON values are not treated as explicit consent', () => {
  assert.match(service, /profile\.emailRemindersEnabled === true && Boolean\(profile\.emailRemindersConsentAt\)/);
  assert.match(script, /profile\.emailRemindersEnabled !== true \|\| !profile\.emailRemindersConsentAt/);
});

test('enabling reminders records consent and disabling removes its timestamp', () => {
  assert.match(service, /changes\.emailRemindersConsentAt = serverTimestamp\(\)/);
  assert.match(service, /changes\.emailRemindersConsentAt = deleteField\(\)/);
});

test('reminder control remains off and disabled until preference loading completes', () => {
  assert.match(home, /useState\(false\).*emailRemindersEnabled/s);
  assert.match(home, /reminderPreferenceLoading \|\| reminderPreferenceBusy/);
  assert.match(home, /reminderPreferenceLoading \? 'Loading…'/);
});

test('Firestore validates the explicit reminder consent timestamp', () => {
  assert.match(rules, /emailRemindersConsentAt/);
  assert.match(rules, /request\.resource\.data\.emailRemindersConsentAt is timestamp/);
});
