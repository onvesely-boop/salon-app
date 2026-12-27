Phase 2 is approved. Build phase 3 from PLAN.md: Firestore, login, offline mode and publishing.

1. List the exact steps I must do myself in the Firebase and GitHub consoles: two projects, EU region, two accounts, public sign-up off, Pages settings. Wait until I confirm.
2. Check the current Firebase and GitHub docs before relying on limits, plan features or API names.
3. Add a Firestore version of BookingStore with offline persistence. Keep the in-memory version for tests.
4. Write security rules that allow only the two user IDs. Test them with the Firebase emulator, including a signed-in stranger and a signed-out visitor.
5. Make "Vše uloženo" show the real sync state.
6. Show clashing bookings in red, as described in PLAN.md.
7. Make the app installable. A new version loads at the next start, never while a booking is open. Show the app version on Zálohy.
8. Add a GitHub Action that runs all tests and publishes to GitHub Pages from main. Mind the /salon-app/ base path.

Use only the salon-test project and invented names. Never ask me to paste a password or key into this chat.

Finish with a short manual test list for the tablet, including flight mode. Stop there.
