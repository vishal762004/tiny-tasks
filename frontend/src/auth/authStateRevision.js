/**
 * Tracks which asynchronous Firebase auth-state callback is still current.
 * A newer auth event invalidates any older callback that has not completed.
 */
export function createAuthStateRevision() {
  let revision = 0;

  return {
    begin() {
      revision += 1;
      return revision;
    },
    isCurrent(candidate) {
      return candidate === revision;
    },
    invalidate() {
      revision += 1;
    },
  };
}
