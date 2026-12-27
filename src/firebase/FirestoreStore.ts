import {
  collection, doc, getDocFromCache, getDocs, onSnapshot, query, waitForPendingWrites, where, writeBatch,
  type DocumentReference, type Firestore, type FirestoreError,
} from 'firebase/firestore';
import { defaultConfig } from '../domain/defaults';
import { cleanName, cleanNote } from '../domain/rules';
import type { BackupStatus, Booking, DayNote, DayNoteHistoryEntry, HistoryEntry, SalonConfig } from '../domain/types';
import type { BookingStore, DataKind, StoreProblem, SyncState } from '../store/BookingStore';

/** After this long without an answer from the server, a change counts as waiting for internet. */
const SLOW_MS = 4000;

export class FirestoreStore implements BookingStore {
  private readonly syncListeners = new Set<(state: SyncState) => void>();
  private readonly problemListeners = new Set<(problem: StoreProblem) => void>();
  private sync: SyncState = 'saving';
  private syncRound = 0;

  constructor(
    private readonly db: Firestore,
    private readonly uid: string,
    readonly kind: DataKind,
  ) {
    // Changes from an earlier visit may still be waiting.
    this.trackSync();
  }

  watchRange(from: string, to: string, cb: (bookings: Booking[]) => void): () => void {
    return this.watchDates('bookings', from, to, cb);
  }

  watchDayNotes(from: string, to: string, cb: (notes: DayNote[]) => void): () => void {
    return this.watchDates('dayNotes', from, to, cb);
  }

  watchConfig(cb: (config: SalonConfig) => void): () => void {
    return onSnapshot(
      doc(this.db, 'config/salon'),
      (s) => cb(s.exists() ? (s.data() as SalonConfig) : defaultConfig),
      this.onReadError,
    );
  }

  watchBackupStatus(cb: (status: BackupStatus) => void): () => void {
    return onSnapshot(
      doc(this.db, 'backupStatus/latest'),
      (s) => cb(s.exists() ? (s.data() as BackupStatus) : { copies: [] }),
      this.onReadError,
    );
  }

  async allBookings(): Promise<Booking[]> {
    const all = await getDocs(collection(this.db, 'bookings'));
    return all.docs.map((d) => d.data() as Booking);
  }

  async save(booking: Booking): Promise<void> {
    await this.write({ ...booking, clientName: cleanName(booking.clientName) });
  }

  async saveDayNote(date: string, text: string): Promise<void> {
    const at = new Date().toISOString();
    const ref = doc(this.db, 'dayNotes', date);
    const before = await this.cached<DayNote>(ref);
    const after: DayNote = { date, text: cleanNote(text), updatedAt: at, updatedBy: this.uid };
    const entryRef = doc(collection(this.db, 'dayNoteHistory'));
    const entry: DayNoteHistoryEntry = { id: entryRef.id, date, before, after, at, by: this.uid };
    this.commit(ref, after, entryRef, entry);
  }

  async cancel(id: string): Promise<void> {
    const booking = await this.cached<Booking>(doc(this.db, 'bookings', id));
    if (!booking) throw new Error(`Unknown booking ${id}`);
    await this.write({ ...booking, status: 'cancelled' });
  }

  async restore(previous: Booking): Promise<void> {
    await this.write(previous);
  }

  syncState(cb: (state: SyncState) => void): () => void {
    this.syncListeners.add(cb);
    cb(this.sync);
    return () => void this.syncListeners.delete(cb);
  }

  problems(cb: (problem: StoreProblem) => void): () => void {
    this.problemListeners.add(cb);
    return () => void this.problemListeners.delete(cb);
  }

  private watchDates<T>(name: string, from: string, to: string, cb: (items: T[]) => void): () => void {
    const range = query(collection(this.db, name), where('date', '>=', from), where('date', '<=', to));
    return onSnapshot(range, (s) => cb(s.docs.map((d) => d.data() as T)), this.onReadError);
  }

  /** Anything on screen is in the local cache, so this never needs internet. */
  private async cached<T>(ref: DocumentReference): Promise<T | null> {
    try {
      const found = await getDocFromCache(ref);
      return found.exists() ? (found.data() as T) : null;
    } catch {
      return null;
    }
  }

  private async write(next: Booking): Promise<void> {
    const at = new Date().toISOString();
    const ref = doc(this.db, 'bookings', next.id);
    const before = await this.cached<Booking>(ref);
    const after: Booking = { ...next, updatedAt: at, updatedBy: this.uid };
    const entryRef = doc(collection(this.db, 'history'));
    const entry: HistoryEntry = { id: entryRef.id, bookingId: next.id, before, after, at, by: this.uid };
    this.commit(ref, after, entryRef, entry);
  }

  /** Saves a record and its history entry. Both are saved, or neither is. */
  private commit(ref: DocumentReference, after: object, entryRef: DocumentReference, entry: object) {
    const batch = writeBatch(this.db);
    batch.set(ref, after);
    batch.set(entryRef, entry);
    // Not awaited: commit() waits for the server, while the change is already on this device.
    batch.commit().catch((error) => {
      console.error(error);
      this.report('write');
    });
    this.trackSync();
  }

  private trackSync() {
    const round = ++this.syncRound;
    this.setSync(navigator.onLine ? 'saving' : 'waiting');
    const slow = setTimeout(() => round === this.syncRound && this.setSync('waiting'), SLOW_MS);
    waitForPendingWrites(this.db)
      .then(() => round === this.syncRound && this.setSync('saved'))
      .catch(() => {}) // the user signed out
      .finally(() => clearTimeout(slow));
  }

  private setSync(state: SyncState) {
    this.sync = state;
    this.syncListeners.forEach((cb) => cb(state));
  }

  private readonly onReadError = (error: FirestoreError) => {
    console.error(error);
    if (error.code === 'permission-denied') this.report('denied');
  };

  private report(problem: StoreProblem) {
    this.problemListeners.forEach((cb) => cb(problem));
  }
}
