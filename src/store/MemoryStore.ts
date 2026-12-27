import { cleanName, cleanNote } from '../domain/rules';
import type { BackupStatus, Booking, DayNote, DayNoteHistoryEntry, HistoryEntry, SalonConfig } from '../domain/types';
import type { BookingStore, SyncState } from './BookingStore';

type Seed = { config: SalonConfig; bookings: Booking[]; backup: BackupStatus; notes?: DayNote[] };

/** Keeps everything in memory and forgets it on reload. */
export class MemoryStore implements BookingStore {
  readonly kind = 'sample';
  readonly history: HistoryEntry[] = [];
  readonly noteHistory: DayNoteHistoryEntry[] = [];
  private readonly bookings: Map<string, Booking>;
  private readonly notes: Map<string, DayNote>;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly seed: Seed,
    private readonly user = 'local',
    private readonly now: () => Date = () => new Date(),
  ) {
    this.bookings = new Map(seed.bookings.map((b) => [b.id, { ...b }]));
    this.notes = new Map((seed.notes ?? []).map((n) => [n.date, { ...n }]));
  }

  watchRange(from: string, to: string, cb: (bookings: Booking[]) => void): () => void {
    return this.watch(() => cb([...this.bookings.values()].filter((b) => b.date >= from && b.date <= to)));
  }

  watchDayNotes(from: string, to: string, cb: (notes: DayNote[]) => void): () => void {
    return this.watch(() => cb([...this.notes.values()].filter((n) => n.date >= from && n.date <= to)));
  }

  async saveDayNote(date: string, text: string): Promise<void> {
    const at = this.now().toISOString();
    const after: DayNote = { date, text: cleanNote(text), updatedAt: at, updatedBy: this.user };
    const before = this.notes.get(date) ?? null;
    this.notes.set(date, after);
    this.noteHistory.push({ id: `n${this.noteHistory.length + 1}`, date, before, after, at, by: this.user });
    this.listeners.forEach((send) => send());
  }

  watchConfig(cb: (config: SalonConfig) => void): () => void {
    cb(this.seed.config);
    return () => {};
  }

  watchBackupStatus(cb: (status: BackupStatus) => void): () => void {
    cb(this.seed.backup);
    return () => {};
  }

  async allBookings(): Promise<Booking[]> {
    return [...this.bookings.values()];
  }

  async save(booking: Booking): Promise<void> {
    this.write({ ...booking, clientName: cleanName(booking.clientName) });
  }

  async cancel(id: string): Promise<void> {
    const booking = this.bookings.get(id);
    if (!booking) throw new Error(`Unknown booking ${id}`);
    this.write({ ...booking, status: 'cancelled' });
  }

  async restore(previous: Booking): Promise<void> {
    this.write(previous);
  }

  syncState(cb: (state: SyncState) => void): () => void {
    cb('saved');
    return () => {};
  }

  problems(): () => void {
    return () => {};
  }

  private watch(send: () => void): () => void {
    this.listeners.add(send);
    send();
    return () => void this.listeners.delete(send);
  }

  private write(next: Booking) {
    const at = this.now().toISOString();
    const after = { ...next, updatedAt: at, updatedBy: this.user };
    const before = this.bookings.get(next.id) ?? null;
    this.bookings.set(next.id, after);
    this.history.push({ id: `h${this.history.length + 1}`, bookingId: next.id, before, after, at, by: this.user });
    this.listeners.forEach((send) => send());
  }
}
