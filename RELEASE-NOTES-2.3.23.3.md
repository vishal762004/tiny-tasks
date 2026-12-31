# Tiny Tasks 2.3.23.3 — Complete daily quote display fix

## Fixes
- Removed the three-line CSS clamp that hid the rest of longer daily quotations on desktop screens with a height of 820 pixels or less.
- Kept the author's attribution visible on short screens; only the optional source note is hidden to save space.
- Bumped the PWA app-shell cache version so installed apps refresh the updated stylesheet.
- Added a regression test to prevent the daily quote from being line-clamped again.

## Verification
Run `npm run test:frontend` and `npm run build` from the project root before deployment.
