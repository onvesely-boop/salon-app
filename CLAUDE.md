# CLAUDE.md

Booking app for a one-person beauty salon. The only daily user is a Czech woman of almost 70, working alone on a Xiaomi Pad 8 in landscape. Her son maintains the app.

Read `PLAN.md` before any work. `design/prototype.html` is the reference for look and behaviour. `design/DESIGN.md` holds colours, sizes and the Czech wording.

## Hard rules

- Work on one phase at a time. Stop at its check and wait for approval.
- This repo is public. Never commit client names, exports, backups, service account keys or `.env` files. All test names are invented.
- All visible text is Czech and lives in `src/i18n/cs.ts`. Code, comments and commits are in English.
- Every destructive action has Undo. Cancelling sets a status and never deletes a record.
- Components never talk to Firebase directly. All reads and writes go through `BookingStore`.
- Booking rules live in pure functions in `src/domain/` with unit tests. No rule logic in components.

## Do not add

These were discussed and rejected. Do not bring them back without being asked:

- client list, client records, or name suggestions in the booking form
- procedures or treatment types
- staff profiles
- online booking by clients, reminders, payments
- health or allergy notes

## Commands

Create these npm scripts in phase 2 and keep them working:

- `npm run dev`: local server
- `npm test`: unit tests (Vitest)
- `npm run e2e`: browser tests (Playwright)
- `npm run build`: type check and production build

A phase is done only when `npm test`, `npm run e2e` and `npm run build` all pass.
