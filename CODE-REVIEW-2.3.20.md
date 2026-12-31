# Source review — Tiny Tasks 2.3.20

## Changes in this release

- Replaced the unbounded overdue-task document scan with a Firestore count aggregation.
- Bounded and ordered recent completion queries so the dashboard reads only the requested number of records.
- Added the composite index required by the completed-task query.
- Validated task IDs before using them as Firestore document paths.
- Rejected invalid task input shapes before building Firestore writes.
- Mapped common Firestore failures to safe user-facing messages instead of displaying raw SDK error text.
- Updated the Apps Script email links to the preferred `tinytasks.web.app` address.
- Added both approved Firebase Hosting sites to the project configuration and preserved the existing address.
- Updated the deployment script to publish Firestore rules, indexes and both Hosting sites after the production preflight and verification gates.
- Replaced stale setup and security documentation, added a source layout guide and removed superseded intermediate release reports.

## Verification completed

- 86 frontend tests passed using Node's built-in test runner.
- JavaScript syntax checks passed for `.js`, `.cjs` and Apps Script `.gs` files.
- Project configuration checks passed.
- JSON parsing passed for the package manifests, lockfile, Firebase configuration, project aliases and Firestore indexes.

## Verification not completed

The preparation environment had Node.js 22.16.0 and npm 10.9.2. This project requires Node.js 24.12+ and npm 11.19+. Dependency installation could not finish because the package registry was unreachable. As a result, this environment could not freshly run:

- Vite production build.
- `npm audit` against the current registry advisory database.
- Firebase Auth/Firestore emulator security tests.
- Browser end-to-end tests.

Run `npm ci` and `npm run verify:all` on the supported Windows runtime before deploying this archive.

## Remaining engineering work

- `Home.jsx` and `PublicHome.jsx` still contain large route-level components and dense JSX. They should be split into focused view components in a separate behavior-preserving refactor.
- The repository does not yet include an ESLint or Prettier toolchain. The dependency lockfile was intentionally not changed to add tools when package installation could not be verified.
- No automated Playwright browser suite is included.
- Firebase App Check enforcement is not configured.
- Activity records are user-owned product history, not tamper-proof audit evidence.
- Account deletion, full data export and scheduled Firestore backups are not implemented.
- The Apps Script scheduler still requires owner authorization, Firestore IAM access, baseline initialization and trigger installation. Hosting deployment does not activate it.

## Security statement

No application can be guaranteed error-free or impossible to hack. Firestore Security Rules remain the primary data authorization boundary. This review improves specific query, validation, error-handling and deployment concerns; it is not an independent penetration test or a security certification.
