import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const launcher = await readFile(new URL('../../scripts/start-emulators.cjs', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
const gitignore = await readFile(new URL('../../.gitignore', import.meta.url), 'utf8');
const readme = await readFile(new URL('../../README.md', import.meta.url), 'utf8');

test('normal emulator startup exports local data on clean shutdown', () => {
  assert.match(launcher, /--export-on-exit=/);
  assert.match(launcher, /\.emulator-data/);
  assert.match(packageJson.scripts.emulators, /start-emulators\.cjs/);
});

test('saved emulator data is imported only after a valid export manifest exists', () => {
  assert.match(launcher, /firebase-export-metadata\.json/);
  assert.match(launcher, /if \(existsSync\(exportMetadata\)\)/);
  assert.match(launcher, /--import=/);
});

test('local emulator export data is excluded from source control and docs explain Ctrl+C persistence', () => {
  assert.match(gitignore, /\.emulator-data\//);
  assert.match(readme, /Ctrl\+C to stop it cleanly/);
  assert.match(readme, /Auth Emulator does not send real email/);
});
