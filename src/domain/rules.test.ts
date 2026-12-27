import { describe, expect, it } from 'vitest';
import { defaultConfig as config } from './defaults';
import {
  activeResources, clashDays, clashLanes, dayBounds, endOf, findProblem, freeGaps, freeStarts, isOpenDay, nextOpenDay, otherBedBookings, stepWeek, visibleDays,
  overlaps, startTimes,
} from './rules';
import type { Booking } from './types';

const { settings, resources } = config;
const TUE = '2027-01-12';
const [bed1, bed2, solarium] = resources as [(typeof resources)[0], (typeof resources)[0], (typeof resources)[0]];
let n = 0;
function book(resourceId: string, start: string, over: Partial<Booking> = {}): Booking {
  const minutes = resources.find((r) => r.id === resourceId)?.slotMinutes ?? 0;
  return {
    id: `t${n++}`, date: TUE, start, minutes, resourceId, clientName: 'Test T.', status: 'booked',
    updatedAt: '', updatedBy: '', ...over,
  };
}
const problem = (b: Booking, existing: Booking[] = []) => findProblem(b, existing, config);

describe('slot lengths and start times', () => {
  it('beds take 60 minutes and the solarium 30', () => {
    expect([bed1.slotMinutes, bed2.slotMinutes, solarium.slotMinutes]).toEqual([60, 60, 30]);
    expect(problem(book('bed-1', '09:00', { minutes: 30 }))).toBe('length');
    expect(problem(book('solarium', '09:00', { minutes: 60 }))).toBe('length');
  });

  it('offers full and half hours only', () => {
    const times = startTimes(settings);
    expect(times).toHaveLength(23);
    expect(times.every((t) => /:(00|30)$/.test(t))).toBe(true);
    expect(problem(book('bed-1', '09:15'))).toBe('start');
  });

  it.each(resources.map((r) => [r.id, r] as const))('%s starts at 7:00 first and 18:00 last', (id, resource) => {
    const free = freeStarts(TUE, resource, [], settings);
    expect([free[0], free.at(-1)]).toEqual(['07:00', '18:00']);
    expect(problem(book(id, '07:00'))).toBeNull();
    expect(problem(book(id, '18:00'))).toBeNull();
    expect(problem(book(id, '06:30'))).toBe('start');
    expect(problem(book(id, '18:30'))).toBe('start');
  });

  it('a bed started at 18:00 ends at 19:00, and the calendar reaches that far', () => {
    expect(endOf(book('bed-1', '18:00'))).toBe(19 * 60);
    expect(dayBounds(config)).toEqual({ from: 7 * 60, to: 19 * 60 });
  });
});

describe('open days', () => {
  it('opens Monday to Friday and closes at weekends', () => {
    const week = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'];
    expect(week.map((d) => isOpenDay(d, settings))).toEqual([true, true, true, true, true, false, false]);
    expect(freeStarts('2027-01-16', bed1, [], settings)).toEqual([]);
    expect(freeGaps('2027-01-17', bed1, [], settings)).toEqual([]);
    expect(problem(book('bed-1', '09:00', { date: '2027-01-16' }))).toBe('closed');
    expect(nextOpenDay('2027-01-16', settings)).toBe('2027-01-18');
    expect(nextOpenDay(TUE, settings)).toBe(TUE);
  });
});

describe('overlaps', () => {
  it.each([['bed-1', '09:30'], ['bed-1', '10:00'], ['bed-1', '10:30'], ['solarium', '10:00']])(
    'refuses an overlap on %s at %s', (id, start) => {
      expect(problem(book(id, start), [book(id, '10:00')])).toBe('taken');
    },
  );

  it('allows touching bookings on both sides', () => {
    const existing = [book('bed-1', '10:00')];
    expect(problem(book('bed-1', '09:00'), existing)).toBeNull();
    expect(problem(book('bed-1', '11:00'), existing)).toBeNull();
  });

  it('ignores cancelled bookings, other days and other resources', () => {
    const slot = book('bed-1', '10:00');
    expect(problem(slot, [book('bed-1', '10:00', { status: 'cancelled' })])).toBeNull();
    expect(problem(slot, [book('bed-1', '10:00', { date: '2027-01-13' })])).toBeNull();
    expect(overlaps(slot, book('bed-2', '10:00'))).toBe(false);
  });

  it('offers only times where the whole slot fits', () => {
    const free = freeStarts(TUE, bed1, [book('bed-1', '09:00'), book('bed-1', '10:30')], settings);
    expect(free.slice(0, 5)).toEqual(['07:00', '07:30', '08:00', '11:30', '12:00']);
  });
});

describe('free gaps', () => {
  it('joins free time and hides gaps that are too short', () => {
    const existing = [book('bed-1', '09:00'), book('bed-1', '10:30')];
    expect(freeGaps(TUE, bed1, existing, settings)).toEqual([
      { start: '07:00', end: '09:00' },
      { start: '11:30', end: '19:00' },
    ]);
  });
  it('ends the solarium day at 18:30', () => {
    expect(freeGaps(TUE, solarium, [], settings)).toEqual([{ start: '07:00', end: '18:30' }]);
  });
  it('is empty on a full day', () => {
    const full = startTimes(settings).map((t) => book('solarium', t));
    expect(freeGaps(TUE, solarium, full, settings)).toEqual([]);
  });
});

describe('two beds at once', () => {
  const others = [book('bed-2', '09:00', { clientName: 'Anna P.' }), book('bed-2', '10:00', { clientName: 'Marta S.' })];
  const names = (b: Booking, ignore?: string) => otherBedBookings(b, others, resources, ignore).map((x) => x.clientName);

  it('is allowed and names the other client', () => {
    expect(problem(book('bed-1', '09:00'), others)).toBeNull();
    expect(names(book('bed-1', '09:00'))).toEqual(['Anna P.']);
  });
  it('names both clients when the time meets two bookings', () => {
    expect(names(book('bed-1', '09:30'))).toEqual(['Anna P.', 'Marta S.']);
  });
  it('gives no notice for touching times, the solarium or the booking being moved', () => {
    expect(names(book('bed-1', '11:00'))).toEqual([]);
    expect(names(book('solarium', '09:00'))).toEqual([]);
    expect(otherBedBookings(book('bed-1', '09:00'), [book('solarium', '09:00')], resources)).toEqual([]);
    expect(names(book('bed-1', '09:00'), others[0]?.id)).toEqual([]);
  });
});

describe('moving a booking', () => {
  const old = book('bed-1', '10:00');
  it('may keep its own slot or overlap it', () => {
    expect(problem(old, [old])).toBeNull();
    expect(problem({ ...old, start: '10:30' }, [old])).toBeNull();
    expect(freeStarts(TUE, bed1, [old], settings, old.id)).toContain('10:00');
  });
  it('may change day, time and resource', () => {
    expect(problem({ ...old, date: '2027-01-13', start: '14:30', resourceId: 'bed-2' }, [old])).toBeNull();
    expect(problem({ ...old, resourceId: 'solarium', minutes: 30 }, [old])).toBeNull();
  });
  it('is still refused on top of someone else', () => {
    expect(problem({ ...old, start: '12:00' }, [old, book('bed-1', '12:00')])).toBe('taken');
  });
});

describe('name and resource', () => {
  it('requires a name that is more than spaces', () => {
    expect(problem(book('bed-1', '09:00', { clientName: '   ' }))).toBe('name');
  });
  it('refuses unknown and inactive resources', () => {
    expect(problem(book('bed-9', '09:00'))).toBe('resource');
    const closed = { ...config, resources: resources.map((r) => ({ ...r, active: r.id !== 'bed-1' })) };
    expect(findProblem(book('bed-1', '09:00'), [], closed)).toBe('resource');
    expect(activeResources(closed).map((r) => r.id)).toEqual(['bed-2', 'solarium']);
  });
});

describe('rules come from settings', () => {
  it('follows changed hours, step and days', () => {
    const other = { ...settings, firstStart: '08:00', lastStart: '10:00', startStepMinutes: 60, openWeekdays: [6] };
    expect(freeStarts('2027-01-16', bed1, [], other)).toEqual(['08:00', '09:00', '10:00']);
    expect(freeStarts(TUE, bed1, [], other)).toEqual([]);
  });
});

describe('days when the clocks change', () => {
  // Europe/Prague changes on Sundays 28 March and 31 October 2027.
  const everyDay = { ...settings, openWeekdays: [1, 2, 3, 4, 5, 6, 7] };
  it.each(['2027-03-28', '2027-10-31'])('%s has the usual times', (date) => {
    expect(freeStarts(date, bed1, [], everyDay)).toEqual(startTimes(settings));
    const nine = book('bed-1', '09:00', { date });
    expect(endOf(nine)).toBe(600);
    expect(freeStarts(date, bed1, [nine], everyDay)).not.toContain('09:30');
    expect(freeStarts(date, bed1, [nine], everyDay)).toContain('10:00');
  });
});

describe('clashes after two devices were offline', () => {
  const a = book('bed-1', '09:00');
  const b = book('bed-1', '09:30');
  const c = book('bed-1', '10:30');
  it('gives overlapping bookings a lane each', () => {
    const lanes = clashLanes(TUE, 'bed-1', [a, b, c]);
    expect([lanes.get(a.id), lanes.get(b.id), lanes.get(c.id)]).toEqual([
      { index: 0, count: 2 }, { index: 1, count: 2 }, undefined,
    ]);
  });
  it('handles the same slot, and ignores cancelled bookings and other resources', () => {
    expect(clashLanes(TUE, 'bed-1', [a, { ...a, id: 'copy' }]).size).toBe(2);
    expect(clashLanes(TUE, 'bed-1', [a, { ...b, status: 'cancelled' }]).size).toBe(0);
    expect(clashLanes(TUE, 'bed-1', [a, book('bed-2', '09:00')]).size).toBe(0);
  });
  it('lists the days, earliest first', () => {
    const later = { ...a, id: 'x', date: '2027-02-01' };
    expect(clashDays([later, { ...later, id: 'y' }, a, b])).toEqual([TUE, '2027-02-01']);
    expect(clashDays([a, c])).toEqual([]);
  });
});

describe('closed days in the calendar', () => {
  const SAT = '2027-01-16';
  const open = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'];
  it('offers open days only', () => expect(visibleDays(TUE, [], settings)).toEqual(open));
  it('never hides a booking or the selected day', () => {
    const saturday = book('bed-1', '09:00', { date: SAT });
    expect(visibleDays(TUE, [saturday], settings)).toEqual([...open, SAT]);
    expect(visibleDays(TUE, [{ ...saturday, status: 'cancelled' }], settings)).toEqual(open);
    expect(visibleDays(SAT, [], settings)).toEqual([...open, SAT]);
  });
  it('steps by a week, and from a closed day to the first open one', () => {
    expect(stepWeek(TUE, 1, settings)).toBe('2027-01-19');
    expect(stepWeek(SAT, 1, settings)).toBe('2027-01-18');
    expect(stepWeek(SAT, -1, settings)).toBe('2027-01-04');
  });
});
