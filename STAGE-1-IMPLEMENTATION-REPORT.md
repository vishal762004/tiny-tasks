# Tiny Tasks 2.3.23.9 — Stage 1 implementation report

## A. Summary

This is a separate working-copy update based on the supplied `Tiny-Tasks-2.3.23.9-Legacy-Profile-Reminder-Fix(1).zip`. The original uploaded archive was not modified. The work focuses on website stabilisation and safe release configuration; it does not redesign the established dashboard or alter production resources.

Implemented in this stage:

- Time-aware overdue calculation using the user's local date and time.
- A dedicated overdue task filter reachable from the dashboard statistic card and desktop/mobile task navigation.
- Dashboard overdue totals that include past due dates and today's tasks whose explicit due time has passed.
- More accurate profile-save failure handling, including a best-effort Firestore rollback when the Firebase Authentication display-name update fails.
- Sign-out state is cleared only after Firebase confirms sign-out; the workspace displays a useful error if sign-out fails.
- The default deployment command now targets only the preferred Hosting target and does not deploy Firestore rules or indexes.
- Documentation and local emulator environment example corrections.

## B. Files changed

- `frontend/src/utils/taskTime.js` — local time formatting and the shared time-aware overdue helper.
- `frontend/src/utils/taskFilters.js` — dedicated overdue filtering.
- `frontend/src/services/todoService.js` — dashboard overdue count includes elapsed due times today while reusing the existing `completed + dueDate` index.
- `frontend/src/components/TaskCard.jsx` — task cards use the shared overdue calculation.
- `frontend/src/routes/Home.jsx` — overdue navigation, correct statistic-card routing, empty states, and sign-out error feedback.
- `frontend/src/auth/AuthContext.jsx` — profile-save rollback/error handling and confirmed sign-out ordering.
- `frontend/tests/taskTime.test.js` — due-date and due-time boundary tests.
- `frontend/tests/taskFilters.test.js` — overdue filter test coverage.
- `frontend/tests/dashboardRecovery.test.js` — dashboard overdue query and navigation coverage.
- `frontend/tests/releaseHardening.test.js` — profile rollback, sign-out and deployment-scope checks.
- `frontend/tests/authMessages.test.js` — updated deployment-script preflight expectations.
- `package.json` — safe Hosting-only default deployment script.
- `README.md` — corrected release and deployment instructions and quote count.
- `docs/FEATURES-AND-SETUP.md` — corrected quote Share-button and deployment notes.
- `DEPLOYMENT_READINESS.md` — updated release readiness instructions for 2.3.23.9.

## C. Files added

- `frontend/.env.emulator.example` — safe local emulator-only settings using the `demo-tiny-tasks` project ID.
- `STAGE-1-IMPLEMENTATION-REPORT.md` — this report.

## D. Files removed

None.

## E. Bugs and behaviour corrected

- A task due today with an explicit due time is now overdue only after that local time has passed. A task with only a due date remains due through that date and becomes overdue on the following local day.
- Completed tasks and invalid due values are not classified as overdue.
- Clicking the Overdue statistic selects an actual overdue filter instead of the generic Open filter.
- Desktop sidebar and mobile task navigation expose the overdue view.
- The overdue view respects the existing bounded-page pagination; a page with no overdue match can still offer older pages when more source tasks exist.
- A profile save no longer reports success unless both Firestore and Firebase Authentication profile updates complete. If the Auth display-name update fails after Firestore succeeds, the code attempts to restore the previous Firestore profile values.
- Failed Firebase sign-out no longer clears local authenticated-user state before sign-out succeeds.

## F. Security and production protection

- No Firestore rules or indexes were changed.
- No Firebase project, Authentication user, Firestore record, Hosting site, IAM permission, billing plan, or live service was changed.
- The packaged Apps Script file was not modified.
- No production deployment or scheduler action was performed.
- The root `npm run deploy` command now delegates to a verification-gated deployment of only `hosting:tinytasks`; it does not deploy Firestore rules or indexes and does not target the legacy Hosting site. A production deployment still requires the user's separate explicit approval.
- The separately uploaded `Code(3).gs` was reviewed but not copied over the reusable `email-reminders/Code.gs`, because it includes a fixed test-account UID/email and account-specific diagnostic functions. The live Apps Script project was not altered.

## G. Code quality

- Shared overdue logic is implemented once and reused by task cards and filters.
- Added deterministic date/time boundary tests using a supplied clock.
- Updated user-facing errors for profile save and sign-out failures.
- No dependencies were added.

## H. Testing

Passed:

- `npm run check:config` — passed.
- `npm run test:frontend` — **111 passed, 0 failed**.
- TypeScript parser syntax pass over all 32 JavaScript/JSX files — no parse diagnostics.
- `node --check` for project CommonJS helper scripts — passed.
- `node --check` for both Apps Script sources after copying to `.js` names for Node's parser — passed.

Not verified in this environment:

- Fresh dependency install and Vite production build.
- Firebase Auth/Firestore Emulator Suite tests.
- `npm audit` vulnerability check.
- Real-browser manual workflows and device testing.

The environment provides Node.js 22.16.0 and npm 10.9.2, below the repository requirements of Node.js 24.12+ and npm 11.19+. `npm ci` timed out in this environment, so a reliable production build and the remaining release checks cannot be claimed. Run `npm ci` and `npm run verify:all` on the supported Windows runtime before accepting this as a release candidate.

## I. Performance and limitations

- Past-date overdue totals use Firestore count aggregation.
- Today's due tasks are read for the current user's account and checked locally against their due times. This reuses the existing `completed + dueDate` composite index and does not require deploying a new index.
- The existing created-time pagination remains in place for the task list; the overdue view can require loading older pages to reach older overdue tasks.
- No bundle-size result is available because the Vite build could not be run here.

## J. Deployment status

- Locally edited working copy: **Yes**.
- Frontend unit tests: **Passed, 111/111**.
- Configuration and source syntax checks: **Passed**.
- Production build: **Not verified**.
- Full emulator/security and dependency audit: **Not verified**.
- Ready for user testing on the supported Node/npm runtime: **Pending those checks**.
- Approved for production deployment: **No**.
- Actually deployed: **No**.
