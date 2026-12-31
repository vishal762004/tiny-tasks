# Firebase email verification and password reset

Tiny Tasks uses Firebase Authentication's built-in email verification and password reset flows. The app's `AuthContext.jsx` sets `handleCodeInApp: false`, so Firebase's hosted action handler is the intended default. Keep the Firebase Console template action URLs at their Firebase-provided defaults unless you have separately verified a custom-domain configuration.

## Local emulator versus production

- With `VITE_USE_FIREBASE_EMULATORS=true`, Firebase Auth Emulator does **not** send real verification or password-reset messages to Gmail. It prints the one-time action URLs in the terminal running `npm run emulators`. Use the newest `To verify the email address ...` link for verification. For password reset, use the newest URL containing `mode=resetPassword`; if it contains `newPassword=YOUR_NEW_PASSWORD`, replace that value with the local test password before opening it.
- The emulator sign-in page intentionally hides the mock Google-provider action. The local mock identity remains covered by the Auth Emulator test suite. `Continue with Google` appears in production Firebase mode and uses real Google OAuth.
- Local emulator accounts are stored under `.emulator-data` after a clean Ctrl+C shutdown and restored on the next `npm run emulators` startup. Local accounts are not copied to or from the production Firebase project.
- With `VITE_USE_FIREBASE_EMULATORS=false` and the production Firebase Web App configuration, Firebase Authentication sends the actual verification/reset email using the configured templates.

## Check the templates

1. Open Firebase Console → Authentication → Templates.
2. Confirm the Email address verification and Password reset templates are enabled and have valid sender/reply-to details.
3. Do not set the action URL to `http://localhost:5173/auth/action`. Firebase rejected that URL in the project owner's setup, and the app is configured to use the hosted action handler.
4. Register a test account and verify the link opens Firebase's hosted action page, completes verification, and allows sign-in.
5. Use **Forgot password?** to test a reset email. Follow the hosted page and then sign in with the new password.

## Troubleshooting

- `auth/operation-not-allowed`: enable Email/Password under Authentication → Sign-in method.
- `auth/expired-action-code` or `auth/invalid-action-code`: request a fresh email; action codes are one-time and expire.
- No production email arrives: check spam/junk, template sender settings, authorized continue URL domain, and Firebase project email sending quotas. In emulator mode, no Gmail message is sent; check the Auth Emulator terminal for the action URL.
- If a link is opened on another device/browser, return to the app and sign in there after completing the action.

Never place passwords, private keys, or service-account credentials in frontend environment variables.
