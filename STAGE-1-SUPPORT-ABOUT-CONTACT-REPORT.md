# Tiny Tasks 2.3.23.9 — Stage 1 About & Help/Contact Addendum

## Status

Implemented in a separate development copy for local user testing. No production deployment or Firebase project changes were made.

## What changed

1. Added `About` and `Help & Contact` sections to the existing public homepage, after the existing `How it works` section.
2. Added desktop navigation links and a compact mobile navigation menu for `How it works`, `About`, and `Help & Contact`.
3. Added an icon-only `CircleHelp` control in the signed-in workspace header. Its accessible name and tooltip are `Help & Contact`; it opens the public homepage at the Help & Contact section.
4. Published the contact details provided by the project owner:
   - Email: `tinytasks.notifications@gmail.com`
   - Phone: `+91 76578 81959`
5. Added support topics for general questions, problem reports, account/sign-in help, feature suggestions and privacy concerns.
6. Added client-side validation, accessible error/status messages, an optional name field, and an email-draft flow.
7. Added documentation for the support flow and its privacy limitations.

## Support form delivery limitation

The form prepares a message in the visitor's own email application using a `mailto:` link. The visitor must review and press Send. The website does not claim that the request has been sent, does not store support message text in Firestore, and does not change the active Apps Script scheduler. A fully server-backed support inbox with automatic delivery confirmation would require a separately reviewed endpoint and abuse controls; it is not part of this addendum.

## Why the quote source line appears

`DailyQuote.jsx` displays a source credit under the quotation. `dailyQuotes.js` includes a small bundled offline starter collection and tries to load/cache a 500-quote collection from the Sagius Philosopher Quotes corpus. The label reads `Offline starter set` when the available collection contains fewer than 500 entries. `Sagius · CC BY 4.0` is the required source/licence attribution recorded in the project. This addendum leaves that attribution unchanged.

## Files changed

- `frontend/src/routes/PublicHome.jsx`
- `frontend/src/routes/Home.jsx`
- `frontend/src/components/HelpContactSection.jsx` (new)
- `frontend/tests/supportContent.test.js` (new)
- `docs/PROJECT-GUIDE.md`
- `docs/SUPPORT-AND-CONTACT.md` (new)

No files were removed. No dependencies, Firebase rules, indexes, project IDs, environment templates, Apps Script files, or deployment targets were changed.

## Verification

- Frontend test suite: 116 passed, 0 failed.
- Project configuration check: passed.
- Production build: not run in this container. The available runtime is Node 22.16/npm 10.9.2, below the repository requirement of Node >=24.12 and npm 11.19; the dependency installation timed out.
- Dependency audit: could not be completed in this container because the npm audit endpoint was unreachable (`EAI_AGAIN registry.npmjs.org`). No dependencies or lockfile entries were changed.
- Firebase rules/security tests: not rerun for this UI-only addendum; `firestore.rules` is unchanged. The previous Stage 1 test run reported 22/22 security tests passed.
- Manual browser testing: still required for the new navigation, support form and mobile layout.

## Deployment status

Not deployed. This package is for local testing only. Production deployment requires the project owner's separate approval after local build and manual testing.


## Follow-up UI correction — December 30, 2026

- Changed the signed-in Help action to use React Router navigation to `/#help-contact` instead of forcing a full browser reload. This keeps the existing Firebase Auth provider mounted while opening the shared Help & Contact section.
- Made the public homepage header sticky at the top and kept all three section links visible without the responsive navigation dropdown. On narrow screens, the navigation wraps into a second row instead of hiding links.
- Removed the quote collection-size / starter-set line from the daily quote card. The Sagius CC BY 4.0 source credit is retained unobtrusively in the public footer.
- Added regression assertions for the Help navigation, sticky header, no-dropdown navigation, and quote-card cleanup.
- Focused support-content regression tests: **7/7 passed** using Node.js 22.16.0.
- Full install/build verification was not completed in this environment: the project requires Node.js `>=24.12.0`, while this environment has Node.js 22.16.0; `npm ci` did not complete within the available execution window.
- Run `npm ci` and `npm run verify:all` using the project's required Node.js version before considering this follow-up fully validated.
