import type { BackupStatus, Booking, DayNote, SalonConfig } from '../domain/types';

/** saved: the server has everything. saving: on its way. waiting: kept on this device until there is internet. */
export type SyncState = 'saved' | 'saving' | 'waiting';

/** sample: invented data in memory. test: the salon-test database. live: real bookings. */
export type DataKind = 'sample' | 'test' | 'live';

/** denied: this account may not read the data. write: the server refused a change, so it was taken back. */
export type StoreProblem = 'denied' | 'write';

/**
 * The only way the app reads or writes data.
 *
 * Every write also adds a history entry. Write promises resolve once the change is stored on this
 * device, not once it reaches the server, so the app keeps working without internet.
 * `cancel` is also the Undo of a new booking, because records are never deleted.
 *
 * Added to the interface in PLAN.md: kind, watchConfig, watchBackupStatus, allBookings, problems
 * and the day notes.
 */
export interface BookingStore {
  readonly kind: DataKind;
  /** Both dates included. Cancelled bookings are delivered too; the domain rules skip them. */
  watchRange(from: string, to: string, cb: (bookings: Booking[]) => void): () => void;
  watchConfig(cb: (config: SalonConfig) => void): () => void;
  watchBackupStatus(cb: (status: BackupStatus) => void): () => void;
  allBookings(): Promise<Booking[]>;
  watchDayNotes(from: string, to: string, cb: (notes: DayNote[]) => void): () => void;
  /** One note per day. An empty text removes it, and saving the earlier text is its Undo. */
  saveDayNote(date: string, text: string): Promise<void>;
  save(booking: Booking): Promise<void>;
  cancel(id: string): Promise<void>;
  restore(previous: Booking): Promise<void>;
  syncState(cb: (state: SyncState) => void): () => void;
  problems(cb: (problem: StoreProblem) => void): () => void;
}
