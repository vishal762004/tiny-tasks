# Security and authentication testing

The automated security suite uses the Firebase Authentication and Cloud Firestore emulators with the demo project ID `demo-tiny-tasks`. It does not connect to the production Firebase project.

## Run all checks

From the project root in Windows Command Prompt:

```cmd
npm ci
npm run verify:all
```

The verification command runs frontend tests, the production build, `npm audit`, and the emulator-backed Auth/Firestore security tests. Stop any manually started emulator process before running the combined command.

## Run the emulators manually

```cmd
npm run emulators
```

In another CMD window:

```cmd
npm run test:rules
```

## Covered scenarios

The suite exercises unauthenticated and unverified access denial, owner-only access, cross-account isolation, profile field restrictions, task field validation, immutable task creation timestamps, append-only activity, dashboard count aggregation, completion/reopen transactions, deletion activity, default-deny paths, Google-provider emulator identity, email registration and verification, and password-reset flows.

The exact test count may change as coverage evolves. A passing result means the tested scenarios passed against the local emulator. It does not replace browser-level testing, production configuration review, live email-delivery checks or an independent security assessment.

## Emulator email behavior

The Auth Emulator does not send real email. It prints verification and password-reset action links in the emulator terminal. For real inbox delivery, use the production Firebase project and test a dedicated account.
