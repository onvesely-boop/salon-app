import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../domain/defaults';
import { findProblem, noteOn } from '../domain/rules';
import type { Booking, DayNote } from '../domain/types';
import { MemoryStore } from './MemoryStore';
import { sampleBackup, sampleBookings } from './sampleData';

const now = new Date('2027-01-12T09:00:00Z');
const make = () => {
  const store = new MemoryStore({ config: defaultConfig, bookings: sampleBookings(now), backup: sampleBackup(now) }, 'me', () => now);
  let seen: Booking[] = [];
  const stop = store.watchRange('2027-01-11', '2027-01-17', (b) => (seen = b));
  return { store, stop, get: (id: string) => seen.find((b) => b.id === id), count: () => seen.length };
};
const fresh: Booking = {
  id: 'new', date: '2027-01-12', start: '12:00', minutes: 60, resourceId: 'bed-1', clientName: '  Nová N. ',
  status: 'booked', updatedAt: '', updatedBy: '',
};

describe('MemoryStore', () => {
  it('saves with a trimmed name, tells watchers and writes history', async () => {
    const { store, get } = make();
    await store.save(fresh);
    expect(get('new')).toMatchObject({ clientName: 'Nová N.', updatedBy: 'me', updatedAt: now.toISOString() });
    expect(store.history).toHaveLength(1);
    expect(store.history[0]).toMatchObject({ bookingId: 'new', before: null, by: 'me' });
  });

  it('cancels by status, keeps the record and can restore it', async () => {
    const { store, get, count } = make();
    const before = get('sample-0') as Booking;
    const total = count();
    await store.cancel('sample-0');
    expect(get('sample-0')?.status).toBe('cancelled');
    expect(count()).toBe(total);
    await store.restore(before);
    expect(get('sample-0')).toMatchObject({ status: 'booked', start: '07:00' });
    expect(store.history.map((h) => h.after.status)).toEqual(['cancelled', 'booked']);
  });

  it('undoes a new booking by cancelling it', async () => {
    const { store, get } = make();
    await store.save(fresh);
    await store.cancel('new');
    expect(get('new')?.status).toBe('cancelled');
    expect(await store.allBookings()).toHaveLength(20);
  });

  it('delivers only the range and stops after unsubscribing', async () => {
    const { store, stop, get, count } = make();
    await store.save({ ...fresh, id: 'later', date: '2027-01-18' });
    expect(get('later')).toBeUndefined();
    const total = count();
    stop();
    await store.save(fresh);
    expect(count()).toBe(total);
  });
});

describe('day notes', () => {
  it('keeps one trimmed note per day, with history, and removes it without deleting', async () => {
    const { store } = make();
    let notes: DayNote[] = [];
    store.watchDayNotes('2027-01-11', '2027-01-17', (n) => (notes = n));
    await store.saveDayNote('2027-01-12', '  První ');
    await store.saveDayNote('2027-01-12', 'x'.repeat(100));
    await store.saveDayNote('2027-01-18', 'Jiný týden');
    expect(notes).toHaveLength(1);
    expect(noteOn('2027-01-12', notes)).toHaveLength(80);
    await store.saveDayNote('2027-01-12', '');
    expect(noteOn('2027-01-12', notes)).toBe('');
    expect(notes).toHaveLength(1);
    expect(store.noteHistory.map((h) => h.before?.text.slice(0, 5) ?? null)).toEqual([null, 'První', null, 'xxxxx']);
  });
});

describe('sample data', () => {
  it.each(['2027-01-12T09:00:00Z', '2027-01-16T09:00:00Z', '2026-12-31T09:00:00Z'])('obeys the rules on %s', (iso) => {
    const bookings = sampleBookings(new Date(iso));
    expect(bookings.map((b) => findProblem(b, bookings, defaultConfig)).filter(Boolean)).toEqual([]);
  });
});
