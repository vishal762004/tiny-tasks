# Tiny Tasks 2.3.23.8 — Explicit email-reminder consent

## Changes
- New accounts now default Very Important task email reminders to OFF.
- Existing legacy `emailRemindersEnabled: true` values without a consent timestamp are treated as OFF.
- Turning reminders on records `emailRemindersConsentAt`; turning them off clears that timestamp.
- The dashboard shows the reminder setting as OFF while its saved preference is loading.
- Firestore rules validate the optional consent timestamp and require it when the preference is enabled.
- The Apps Script reminder worker requires both explicit ON and a consent timestamp.
- The PWA shell cache is versioned for this release.

## Migration notes
- No bulk production-data change is required. Existing profiles without a consent timestamp are safely treated as opted out.
- Users who want email reminders can enable them in the dashboard; that action records consent.
- No Hosting deployment or Firestore rules deployment has been performed as part of preparing this source package.
