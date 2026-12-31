# Tiny Tasks 2.3.23.10 — release readiness

## Release scope

- Preserves the existing React/Firebase application and dashboard sections.
- Keeps both Firebase Hosting sites configured: `tinytasks.web.app` and `tiny-tasks-production.web.app`.
- Calculates overdue status using the user's local date and, when supplied, the task's local due time.
- Keeps dashboard queries bounded where the existing data model permits and reuses the existing `completed + dueDate` composite index for today's due tasks.
- Keeps optional Apps Script email delivery separate from Hosting deployment.

## Checks required before release

Run these commands on the supported runtime (Node.js 24.12+ and npm 11.19+):

```cmd
npm ci
npm run verify:all
```

Also complete the manual browser checks listed in `docs/FEATURES-AND-SETUP.md` and `SECURITY-TESTING.md`. A passing automated suite is evidence for the tested cases only; it does not certify that the application is error-free or free from all security risks.

## Production deployment safeguards

- `npm run deploy` runs the verification suite and deploys only `hosting:tinytasks`.
- It does not deploy Firestore rules or indexes.
- The original Hosting site remains separately configured and is not changed by the preferred-site deployment.
- Firestore rules and index deployments require separate review and explicit approval.
- Do not deploy until the user has tested and approved the release.

## Production checks

- Confirm both Hosting sites load.
- Confirm both public domains are authorized in Firebase Authentication.
- Test email/password registration, verification, sign-in, sign-out and password reset using a dedicated account.
- Test Google OAuth against the real Firebase project.
- Verify the Apps Script scheduler independently; do not infer production email delivery from the frontend build.
- Confirm required Firestore indexes are present in production before relying on new query paths.
