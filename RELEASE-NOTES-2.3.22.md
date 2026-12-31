# Tiny Tasks 2.3.22 — Dashboard interaction fixes

## Changes

- Completed-task history now reads bounded, chronologically ordered activity and task records using single-field indexes, avoiding a dependency on newly deployed composite indexes for the dashboard history panel.
- Recently planted task cards open a read-only details view instead of the task editor.
- Completed tasks no longer expose the edit action in the main task list; reopening remains available through the completion control.
- Profile avatar fallback uses the first character of the account email name, or the first two characters when it begins with a number (for example, `V` or `23`). A selected profile photo continues to take precedence.
- Release and PWA cache metadata updated to 2.3.22.

## Verification

- Project configuration check: passed.
- Frontend automated tests: 88 passed, 0 failed.
- Production build: not verified in the packaging environment because it runs Node.js 22.16.0 while this project requires Node.js 24.12.0 or newer, and dependency installation did not complete within the available runtime. Run `npm ci`, `npm run verify:all` on the user's Node 24 environment before deployment.
