# Tiny Tasks 2.3.23.9 — Legacy profile reminder-permission fix

## Changes
- Fixed Firestore profile update rules so legacy profiles with missing or null optional display fields can update their email-reminder consent preference.
- Validate display name, photo URL and avatar data when those fields are changed, rather than requiring unrelated legacy fields to be valid during a reminder-only update.
- Enforce a consistent reminder consent state: enabled requires a timestamp; disabled requires the consent timestamp to be absent.
- Added emulator security regression tests for legacy profile shapes and reminder opt-in/opt-out.
- Bumped the PWA app-shell cache version.

## Important
- This is a source correction. Firestore rules must be loaded into the local emulator for local testing and deployed to production only after explicit approval.
- Do not install the Apps Script scheduler until the website and rules are verified together.

## Permission-denied diagnosis
The profile update rule previously required `displayName` and `photoURL` to be valid strings on every profile update, including changes limited to the reminder preference. Older user profiles can have optional display fields missing or null. The updated rule validates those fields only when they are changed, while the allowed changed-key list continues to prohibit changing `uid` or `email`.
