import { describe, expect, it } from 'vitest';
import { backupHealth } from './backup';
import { addDays, dayOfMonth, monthIndex, toMinutes, toTime, wallClock, weekdayOf, weekOf } from './time';

describe('dates', () => {
  it('converts times both ways', () => {
    expect(toMinutes('09:30')).toBe(570);
    expect(toTime(570)).toBe('09:30');
  });
  it('builds a week that crosses a month', () => {
    expect(weekOf('2027-04-01')).toEqual([
      '2027-03-29', '2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02', '2027-04-03', '2027-04-04',
    ]);
  });
  it('builds the same week that crosses a year from either side', () => {
    const week = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
    expect(weekOf('2026-12-31')).toEqual(week);
    expect(weekOf('2027-01-01')).toEqual(week);
    expect(weekOf('2027-01-03')).toEqual(week);
  });
  it('knows leap days', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
  it('reads parts of a date', () => {
    expect([weekdayOf('2027-01-11'), weekdayOf('2027-01-17')]).toEqual([1, 7]);
    expect([dayOfMonth('2027-01-12'), monthIndex('2027-01-12')]).toEqual([12, 0]);
  });
});

describe('days when the clocks change', () => {
  it('steps over them one day at a time', () => {
    expect(addDays('2027-03-27', 1)).toBe('2027-03-28');
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29');
    expect(addDays('2027-10-31', 1)).toBe('2027-11-01');
    expect(weekOf('2027-03-28')).toHaveLength(7);
    expect(weekOf('2027-10-31')[0]).toBe('2027-10-25');
  });
  it('reads the salon clock before and after each change', () => {
    const at = (iso: string) => wallClock(new Date(iso), 'Europe/Prague');
    expect(at('2027-03-28T00:59:00Z')).toEqual({ date: '2027-03-28', time: '01:59' });
    expect(at('2027-03-28T01:00:00Z')).toEqual({ date: '2027-03-28', time: '03:00' });
    expect(at('2027-10-31T00:30:00Z').time).toBe('02:30');
    expect(at('2027-10-31T01:30:00Z').time).toBe('02:30');
  });
  it('uses the salon date, not the UTC date', () => {
    expect(wallClock(new Date('2027-01-11T23:30:00Z'), 'Europe/Prague')).toEqual({ date: '2027-01-12', time: '00:30' });
  });
});

describe('backup health', () => {
  const now = new Date('2027-01-12T10:00:00Z');
  const health = (at: string) => backupHealth({ copies: [{ at, bookings: 1 }] }, now);
  it('warns only after 48 hours', () => {
    expect(health('2027-01-10T10:00:00Z')).toBe('ok');
    expect(health('2027-01-10T09:59:00Z')).toBe('stale');
    expect(backupHealth({ copies: [] }, now)).toBe('none');
  });
});
