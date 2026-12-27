Read CLAUDE.md, PLAN.md and design/DESIGN.md. Open design/prototype.html and look at the PNG files in design/.

Build phase 2 only: a local app with invented data. No Firebase, no login, no deployment.

Stack: React, TypeScript (strict), Vite, Vitest, Playwright.

Build:
1. Booking rules as pure functions in src/domain/: free start times, overlap check, two-bed notice, open days.
2. The BookingStore interface from PLAN.md with an in-memory version and seed data.
3. All five screens from PLAN.md, matching the prototype.
4. All Czech text in src/i18n/cs.ts.
5. On Zálohy, show clearly marked sample backup data. The Excel export must work for real.

Unit tests must cover:
- every row of the booking rules table
- 7:00 and 18:00 as first and last start on every resource
- a move that keeps the same slot
- weekends closed
- a week that crosses a month and a year
- the days when the clocks change

Playwright tests, with touch, at 1280x854 and at 1280x740 (browser bars visible):
- book on each resource
- move a booking from one bed to the other and to another day
- cancel, then undo
- undo from the saved screen
- the two-bed notice appears and does not block saving
- the whole day is visible without scrolling
- the name field and save button stay reachable at 1280x420 (keyboard open)

First show me the file plan and anything in PLAN.md that is unclear or contradictory. Wait for my OK before writing code. Stop at the end of phase 2.
