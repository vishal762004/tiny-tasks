# Tiny Tasks 2.3.23.6 — One personalized daily quote

## Daily inspiration
- Removed the second “Keep this close” quote card. The workspace now displays exactly one daily thought.
- Uses a 500-quote collection downloaded from the existing Sagius quote source and cached locally. The existing offline starter set remains available when the source cannot be reached.
- Migrated the quote cache key to v3 so older 365-entry caches are replaced.
- Personalizes the daily rotation using the signed-in account ID and local calendar date. Each account follows a stable 500-day rotation.
- The sidebar quote card fills the available space. Only the quotation text region scrolls; “Today’s thought” and the author stay fixed.
- Mobile layout retains one compact quote card.

## Verification
- Frontend tests cover the 500-entry pool, account-specific rotation, single-quote layout, and quote-only scrolling.
- Production build verification must be run on Node.js 24.12+ and npm 11.19+.

## Note on uniqueness
The per-account selection is deterministic and personalized. Absolute global uniqueness for every account on a day cannot be guaranteed by client-side selection alone with a finite 500-quote pool; that requires coordinated server-side allocation (and at most 500 distinct assignments per day).
