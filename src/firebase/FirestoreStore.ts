import {
  collection, doc, getDocFromCache, getDocs, onSnapshot, query, waitForPendingWrites, where, writeBatch,
  type Firestore, type FirestoreError,
} from 'firebase/firestore';
import { defaultConfig } from '../domain/defaults';
import { cleanName } from '../domain/rules';
import type { BackupStatus, Booking, HistoryEntry, SalonConfig } from '../domain/types';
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
    const range = query(collection(this.db, 'bookings'), where('date', '>=', from), where('date', '<=', to));
    return onSnapshot(range, (s) => cb(s.docs.map((d) => d.data() as Booking)), this.onReadError);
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

  async cancel(id: string): Promise<void> {
    const booking = await this.cached(id);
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

  /** Anything on screen is in the local cache, so this never needs internet. */
  private async cached(id: string): Promise<Booking | null> {
    try {
      const found = await getDocFromCache(doc(this.db, 'bookings', id));
      return found.exists() ? (found.data() as Booking) : null;
    } catch {
      return null;
    }
  }

  private async write(next: Booking): Promise<void> {
    const at = new Date().toISOString();
    const before = await this.cached(next.id);
    const after: Booking = { ...next, updatedAt: at, updatedBy: this.uid };
    const entryRef = doc(collection(this.db, 'history'));
    const entry: HistoryEntry = { id: entryRef.id, bookingId: next.id, before, after, at, by: this.uid };

    // Both records are saved, or neither is.
    const batch = writeBatch(this.db);
    batch.set(doc(this.db, 'bookings', next.id), after);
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
