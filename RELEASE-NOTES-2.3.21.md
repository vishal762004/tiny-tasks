# Tiny Tasks 2.3.21 — Dashboard and profile refinements

## Changes
- Improved the completed-history fallback so it can read completed tasks without depending on the composite task index.
- Removed quote saving from the daily-thought card; sharing remains available.
- Added user-specific daily quote rotation with a 365-quote source collection downloaded once and cached locally for offline use. A small attributed starter set is bundled for first-load/offline fallback.
- Added a profile editor for display name and profile picture only. Profile images are resized in the browser and stored in the user's existing Firestore profile document; no paid storage service is required.
- Reduced the registration password minimum to eight characters.
- Password-reset confirmation now tells users to check Spam/Junk if the message is not in the inbox.

## Quote data attribution
The daily quote collection is based on the English Sagius Philosopher Quotes corpus, curated by Sagius and released under CC BY 4.0. Attribution: Sagius (https://sagius.app). Source: https://github.com/gmalmeida/philosopher-quotes.

## Deployment note
Deploy the updated Firestore rules together with Hosting because the user profile document now supports the `avatarData` field. Do not deploy until local manual checks are complete.
