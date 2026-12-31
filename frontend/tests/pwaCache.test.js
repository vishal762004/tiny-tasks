import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const serviceWorker = await readFile(new URL('../public/service-worker.js', import.meta.url), 'utf8');

test('PWA app-shell cache is versioned with the current release', () => {
  assert.match(serviceWorker, /const CACHE_NAME = 'tiny-tasks-app-shell-v2\.3\.23\.10'/);
  assert.doesNotMatch(serviceWorker, /tiny-tasks-app-shell-v2\.3\.23\.6(?:['-])/);
});

test('service worker removes only older Tiny Tasks app-shell caches during activation', () => {
  assert.match(serviceWorker, /cacheName\.startsWith\('tiny-tasks-app-shell-'\)/);
  assert.match(serviceWorker, /cacheName !== CACHE_NAME/);
});
