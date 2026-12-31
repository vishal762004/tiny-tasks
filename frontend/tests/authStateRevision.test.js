import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthStateRevision } from '../src/auth/authStateRevision.js';

test('a newer Firebase auth event invalidates an older pending callback', () => {
  const revision = createAuthStateRevision();
  const first = revision.begin();
  const second = revision.begin();

  assert.equal(revision.isCurrent(first), false);
  assert.equal(revision.isCurrent(second), true);
});

test('unmount invalidation prevents a pending auth callback from updating state', () => {
  const revision = createAuthStateRevision();
  const pending = revision.begin();

  revision.invalidate();

  assert.equal(revision.isCurrent(pending), false);
});
