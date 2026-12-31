# Security model

## Authentication

- Firebase Authentication manages credentials and ID tokens. The application does not store passwords or create its own authentication tokens.
- The private workspace requires a signed-in user with a verified email address.
- Google sign-in uses Firebase Authentication's Google provider.
- Email verification and password-reset actions use Firebase's hosted email action handler and return to the configured application origin.

## Firestore authorization

- User data is stored below `users/{uid}/...`.
- Rules require a verified Firebase ID token and compare the document path UID with `request.auth.uid`.
- Task and profile fields are validated in `firestore.rules`; client-side validation is only a usability layer.
- A final catch-all rule denies access to all paths not explicitly allowed.
- Activity records are user-owned application history, not immutable compliance audit records. A user can create client-originated activity entries for their own account.

## Browser configuration

- `VITE_` variables are public and can be read from the deployed JavaScript bundle.
- Never place service-account credentials, private OAuth secrets, passwords or other privileged secrets in frontend source or environment files.
- Keep `.env.local` and `.env.production.local` out of source control.
- Production builds reject emulator mode and require the expected Firebase project ID.

## Email scheduler

The optional Apps Script uses its owner's Google identity to access Firestore and send email. Treat it as privileged server-side code: restrict project editor access, grant only the required IAM role, review OAuth scopes, and do not publish it as a public web app. Email delivery is subject to Google quotas, trigger delays and the non-atomic boundary between sending mail and recording delivery state.

## Known limitations

- No App Check enforcement is configured in this release.
- There is no server-side administrator role or immutable audit log.
- Account deletion and full user-data export are not implemented.
- Scheduled Firestore backups/PITR are not enabled on the Spark plan.
- The PWA is not a separately signed native Android or Windows application.
- Security tests cover specific emulator scenarios; they do not prove the absence of all vulnerabilities.

## Reporting

Report suspected security issues privately to the project maintainer. Do not publish exploit details or user data.
