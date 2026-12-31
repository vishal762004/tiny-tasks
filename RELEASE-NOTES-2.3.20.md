# Tiny Tasks 2.3.20

## Maintenance and engineering changes

- Updated project metadata and documentation to the current release.
- Corrected the preferred application URL used in reminder emails.
- Added independent Firebase Hosting configuration for the preferred and existing site addresses.
- Bounded recent-completion queries and replaced the dashboard overdue-task document scan with a Firestore count aggregation.
- Added the composite index required by the bounded completed-task query.
- Validated task IDs before using them in Firestore document paths.
- Added safer task input shape validation and reduced exposure of raw SDK errors in the workspace UI.
- Replaced stale setup/security documentation and removed superseded intermediate release reports.

## Verification status

- 86 frontend tests passed with Node’s built-in test runner.
- JavaScript/Apps Script syntax checks passed for `.js`, `.cjs` and `.gs` sources.
- Project configuration checks passed.

This archive was prepared in an environment with Node.js 22.16.0, while the project requires Node.js 24.12.0 or newer. Dependency installation could not complete because package-registry access was unavailable in the build environment. Therefore, this release has **not** been certified by a fresh build, test run or npm audit after these changes. Run `npm ci` and `npm run verify:all` with the required Node/npm versions before deploying.
