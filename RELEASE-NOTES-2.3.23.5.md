# Tiny Tasks 2.3.23.5 — Motivation sidebar and first-task onboarding

## Improvements
- Removed the Quick Capture panel from the desktop sidebar.
- Replaced the unused sidebar area with a daily motivation board showing the complete daily quotation and a second short supporting quotation with attribution.
- Removed independent vertical scrolling from the desktop sidebar so the Tiny Tasks brand and navigation remain pinned while the main workspace scrolls.
- Kept the sidebar layout responsive for shorter desktop viewports.
- Replaced the empty-account 0% progress ring with a first-step welcome panel and onboarding copy.
- Added a more encouraging first-task empty state and clearer copy for users who have completed every current task.
- Kept genuine completion percentages for accounts that have at least one task. When tasks exist but none are complete, the dashboard explains what the first milestone will be.
- Updated the PWA app-shell cache version.

## Verification
Run `npm run test:frontend` and `npm run build` from the project root before deployment.
