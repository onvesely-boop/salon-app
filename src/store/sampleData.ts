import { defaultConfig } from '../domain/defaults';
import { nextOpenDay } from '../domain/rules';
import { wallClock, weekOf } from '../domain/time';
import type { BackupStatus, Booking, DayNote } from '../domain/types';

// All names are invented. Row: day of the week (Monday = 0), resource, start, name.
const ROWS: [number, string, string, string][] = [
  [1, 'bed-1', '07:00', 'Helena M.'],
  [1, 'bed-1', '09:00', 'Anna P.'],
  [1, 'bed-1', '14:00', 'Olga D.'],
  [1, 'bed-2', '08:00', 'Věra K.'],
  [1, 'bed-2', '11:00', 'Marta S.'],
  [1, 'bed-2', '18:00', 'Lucie B.'],
  [1, 'solarium', '08:30', 'Ivana R.'],
  [1, 'solarium', '15:00', 'Olga D.'],
  [2, 'bed-1', '09:30', 'Marta S.'],
  [2, 'bed-1', '12:00', 'Věra K.'],
  [2, 'bed-2', '10:30', 'Lucie B.'],
  [2, 'solarium', '14:00', 'Helena M.'],
  [3, 'bed-1', '07:00', 'Ivana R.'],
  [3, 'bed-1', '13:00', 'Olga D.'],
  [3, 'bed-2', '10:00', 'Anna P.'],
  [3, 'bed-2', '14:30', 'Helena M.'],
  [3, 'bed-2', '16:30', 'Lucie B.'],
  [3, 'solarium', '11:00', 'Marta S.'],
  [3, 'solarium', '12:30', 'Věra K.'],
];

/** Bookings for the current week, or the next one at a weekend. */
export function sampleBookings(now: Date): Booking[] {
  const { settings, resources } = defaultConfig;
  const week = weekOf(nextOpenDay(wallClock(now, settings.timeZone).date, settings));
  return ROWS.map(([day, resourceId, start, clientName], i) => ({
    id: `sample-${i}`,
    date: week[day] as string,
    start,
    minutes: resources.find((r) => r.id === resourceId)?.slotMinutes ?? 0,
    resourceId,
    clientName,
    status: 'booked',
    updatedAt: now.toISOString(),
    updatedBy: 'sample',
  }));
}

export function sampleNotes(now: Date): DayNote[] {
  const { settings } = defaultConfig;
  const week = weekOf(nextOpenDay(wallClock(now, settings.timeZone).date, settings));
  const text = 'Odpoledne přijde technik na solárium';
  return [{ date: week[3] as string, text, updatedAt: now.toISOString(), updatedBy: 'sample' }];
}

/** Pretends that a copy was made every 24 hours, the last one a few hours ago. */
export function sampleBackup(now: Date): BackupStatus {
  const last = now.getTime() - 5 * 3_600_000;
  return {
    copies: [412, 409, 409, 407, 405].map((bookings, i) => ({
      at: new Date(last - i * 86_400_000).toISOString(),
      bookings,
    })),
  };
}
