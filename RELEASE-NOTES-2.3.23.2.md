# Tiny Tasks 2.3.23.2 — Daily quote cache hotfix

## Fixes
- Bumped the daily quote cache key so existing browsers do not keep reusing the earlier uncorrected quote cache.
- Normalized cached quotations before use, including the known truncated faith quotation.
- Decoded numeric HTML character references such as `&#x20;` in quote text so encoded spaces display as ordinary spaces.
- Corrected the faith quotation category from the misleading `Dream` label to `Faith`.
- Added regression coverage for encoded spaces and stale cached quotations.

## Verification
Run `npm run test:frontend` from the project directory, followed by the normal build and verification steps before deploying.
