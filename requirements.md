# Tiny Tasks requirements

- Visitors can understand the product and explore a realistic workspace preview before signing in.
- Accounts support email/password registration, email verification, password reset, sign-out, and Google sign-in with explicit recovery states.
- Private task data is isolated by Firebase user ID and protected by restrictive Firestore rules.
- Users can create, edit, complete, reopen, delete, search, filter, paginate, and clear completed tasks.
- Tasks support descriptions, due dates, due times, and four priority levels.
- The dashboard exposes open, completed, overdue, completion rate, recent tasks, and recent completion activity.
- Daily inspiration works offline, is deterministic by local calendar day, and keeps favorites isolated per account/browser.
- Reminder preferences are transparent: the app must distinguish saving a preference from actual email delivery, which requires the documented scheduler setup.
- The UI must be responsive and accessible on desktop, tablet, and mobile, with no oversized blank green region.
- The web app must provide reliable SPA routing, metadata, and installable PWA behavior.
- Production release must pass frontend tests and build; live Firebase credentials, authorized domains, OAuth provider, and scheduler setup remain environment-specific release gates.
