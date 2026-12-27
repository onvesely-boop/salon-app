import { cleanName } from '../domain/rules';
import type { BackupStatus, Booking, HistoryEntry, SalonConfig } from '../domain/types';
import type { BookingStore, SyncState } from './BookingStore';

type Seed = { config: SalonConfig; bookings: Booking[]; backup: BackupStatus };

/** Keeps everything in memory and forgets it on reload. */
export class MemoryStore implements BookingStore {
  readonly kind = 'sample';
  readonly history: HistoryEntry[] = [];
  private readonly bookings: Map<string, Booking>;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly seed: Seed,
    private readonly user = 'local',
    private readonly now: () => Date = () => new Date(),
  ) {
    this.bookings = new Map(seed.bookings.map((b) => [b.id, { ...b }]));
  }

  watchRange(from: string, to: string, cb: (bookings: Booking[]) => void): () => void {
    const send = () => cb([...this.bookings.values()].filter((b) => b.date >= from && b.date <= to));
    this.listeners.add(send);
    send();
    return () => void this.listeners.delete(send);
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

  private write(next: Booking) {
    const at = this.now().toISOString();
    const after = { ...next, updatedAt: at, updatedBy: this.user };
    const before = this.bookings.get(next.id) ?? null;
    this.bookings.set(next.id, after);
    this.history.push({ id: `h${this.history.length + 1}`, bookingId: next.id, before, after, at, by: this.user });
    this.listeners.forEach((send) => send());
  }
}
