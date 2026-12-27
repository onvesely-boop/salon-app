# Salon booking app: build plan

Version for Claude Code, 27 December 2026.

## Goal

Replace an Excel sheet with a tablet app in which the owner books a client in three steps: tap a free space, write the name, save.

## The salon

- One person, about 3 days a week, about 8 bookings a day, roughly 100 a month
- Three resources, each booked separately: Lehátko 1, Lehátko 2, Solárium
- All weekdays are open. She decides which days she works by what she books.
- Device: Xiaomi Pad 8, Android, 11.2 inch, 3:2 screen, landscape

## Booking rules

| Rule | Value |
| --- | --- |
| Bed slot | always 60 minutes |
| Solarium slot | always 30 minutes |
| Start times | full and half hours only |
| First start | 7:00 |
| Last start | 18:00 on every resource (a bed then ends at 19:00) |
| Open days | Monday to Friday |
| Same resource, overlapping times | refused |
| Touching bookings (one ends 10:00, next starts 10:00) | allowed |
| Both beds at the same time | allowed, with a notice naming the other client |
| Solarium at the same time as a bed | allowed, no notice |
| Moving a booking | ignores its own old slot; can change day, time and resource |
| Name | required, trimmed, free text |

Resources, slot lengths, hours and open days are data in settings, not constants spread through the code.

## Screens

1. **Kalendář**: one day, three columns, the whole day visible without scrolling. Free spaces are large buttons that prefill place and time. A week strip changes the day and shows open days only; a closed day appears only if it has a booking. The right panel shows the first booking of the day and counts per resource. Each day can have one short note (up to 80 characters), shown in the lower part of its own box in the week strip and in full in the right panel. The way to add it stays small on purpose.
2. **Nová rezervace** (right panel): name, place, time. Only free times are offered. Changing the day keeps the name and place.
3. **Booking detail** (right panel): move or change, cancel.
4. **Saved**: full screen summary with place, name, date and time range. Buttons: Hotovo, Další rezervace, Vrátit zpět. Also shown after a change.
5. **Zálohy**: time of the last backup, recent copies, Excel export, app version. There is no restore button here on purpose.

The backup list in the prototype is sample data. In the real app the nightly job writes its result to `backupStatus`, and this screen reads it. If the last backup is older than 48 hours, the screen must say so plainly instead of "Rezervace jsou v bezpečí".

The "Vše uloženo" sign must tell the truth: saved, or waiting for internet.

## Architecture

| Part | Choice | Reason |
| --- | --- | --- |
| App | React, TypeScript, Vite, installable web app (PWA) | no app store |
| Hosting | GitHub Pages from the public repo `salon-app` | free for public repos |
| Database | Firebase Firestore, EU region | offline mode built in, free quota far above this usage |
| Login | Firebase email and password, two accounts: hers and her son's | keeps strangers out; she signs in once |
| Backup | scheduled GitHub Action in the private repo `salon-backup` | client names never touch the public repo |

Two Firebase projects: `salon-test` with invented data and `salon-live`.

The Firebase web config is not a secret and may be in the public repo. Access is protected by security rules that allow only the two known user IDs. Public sign-up is switched off.

## Data model

Dates and times are stored as salon wall-clock values, not UTC. A 9:00 booking stays 9:00 when the clocks change.

```ts
type Resource = {
  id: string;            // 'bed-1' | 'bed-2' | 'solarium'
  name: string;          // 'Lehátko 1'
  kind: 'bed' | 'solarium';
  slotMinutes: number;   // 60 | 30
  order: number;
  active: boolean;
};

type Booking = {
  id: string;
  date: string;          // '2027-01-12'
  start: string;         // '09:30'
  minutes: number;       // copied from the resource when saved
  resourceId: string;
  clientName: string;
  status: 'booked' | 'cancelled';
  updatedAt: string;     // ISO timestamp
  updatedBy: string;     // user id
};

type HistoryEntry = {
  id: string;
  bookingId: string;
  before: Booking | null;
  after: Booking;
  at: string;
  by: string;
};

// One per day, stored under its date. An empty text means no note.
type DayNote = {
  date: string;
  text: string;
  updatedAt: string;
  updatedBy: string;
};
// Changes to notes go to their own history, in the same shape as HistoryEntry.

type Settings = {
  timeZone: string;      // 'Europe/Prague' is assumed, confirm
  openWeekdays: number[];// 1 to 5, Monday = 1
  firstStart: string;    // '07:00'
  lastStart: string;     // '18:00'
  startStepMinutes: number; // 30
};
```

```ts
interface BookingStore {
  watchRange(from: string, to: string, cb: (b: Booking[]) => void): () => void;
  save(booking: Booking): Promise<void>;     // also writes a HistoryEntry
  cancel(id: string): Promise<void>;         // sets status, writes a HistoryEntry
  restore(previous: Booking): Promise<void>; // used by Undo
  watchDayNotes(from: string, to: string, cb: (n: DayNote[]) => void): () => void;
  saveDayNote(date: string, text: string): Promise<void>; // also writes history
  syncState(cb: (s: 'saved' | 'waiting') => void): () => void;
}
```

Known limit: if the owner and her son book the same slot while one device is offline, both bookings are kept. After syncing, the calendar shows both in red and asks her to move one.

## Backup and restore

| Layer | Covers | Kept |
| --- | --- | --- |
| Undo and history | a wrong tap | permanently |
| Nightly copy | damaged or wiped database | 90 days |
| Monthly copy | a problem noticed late | 12 months |
| Excel export on the tablet | her son is unreachable | until she deletes it |

The Excel export is made only on the tablet, with the button on Zálohy. She can read it and keep booking in it if the app is broken. It is not encrypted and only as fresh as her last tap, so it does not replace the nightly copy.

Nightly job, in `salon-backup`:

1. Read all collections with a read-only service account.
2. Write one JSON file. No Excel file: only her son can open these copies, and the restore script reads JSON. Compare counts with the previous night and fail loudly if records disappeared.
3. Encrypt it with `age`. Only the public key is in the repo.
4. Store it as a workflow artifact with a retention period, so old copies expire by themselves. Do not commit it: git history would keep client names forever.
5. With a second, narrowly limited account, write only the time and counts to `backupStatus` in Firestore.
6. Ping a monitoring service. If a ping is missed, it emails her son.

Restore is a script that runs on her son's laptop, with a write key that never leaves it:

1. Pick a date and decrypt the copy.
2. Load it into `salon-test` and print what would change.
3. After a typed confirmation, back up the current live state, then write to `salon-live`.

The decryption key is kept in a password manager and printed on paper. Without it the backups are useless.

## Phases

| Phase | Result | Check before moving on |
| --- | --- | --- |
| 1 | Prototype test, no code | She books, moves and cancels on her own tablet without help |
| 2 | Local app with fake data | All booking rules covered by tests; browser tests pass |
| 3 | Firestore, login, offline, published on GitHub Pages | A booking made in flight mode appears on a second device after reconnecting; a stranger's account is refused |
| 4 | Backup, alert and restore | The test database is wiped and brought back; a stopped job triggers the email |
| 5 | Import from Excel | Counts match her sheet; she checks one week by eye |
| 6 | Two weeks with Excel in parallel | No differences in the last five working days |
| 7 | Excel becomes read-only | |

Backup comes before real data on purpose.

## Risks to keep in mind

- **Small targets:** booked solarium slots are about 27 px high, below the usual 44 px, so that the whole day fits on one screen. If she struggles, use taller rows with scrolling.
- **Keyboard:** the Android keyboard must not cover the name field or the save button.
- **Finding a booking:** with no client list she has to look through the days. A name search is the likely first addition, but only if asked for.
- **Personal data:** names are personal data. EU region, two accounts only, and a way to delete one person's bookings.
- **Updates:** a new version loads at the next start, never while a booking is open.

## Still open

- Does the 18:00 limit mean the last start (assumed) or the end of work?
- Does she ever take clients on weekends? Assumed no.
- Is the salon in the Czech time zone? Assumed yes.
- Is the salon Wi-Fi reliable?
- A copy of the Excel sheet is needed before phase 5.
