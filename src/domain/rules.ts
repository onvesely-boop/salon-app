import { addDays, toMinutes, toTime, weekOf, weekdayOf } from './time';
import type { Booking, DayNote, Resource, SalonConfig, Settings } from './types';

export type Slot = Pick<Booking, 'date' | 'start' | 'minutes' | 'resourceId'>;
export type Problem = 'name' | 'resource' | 'closed' | 'start' | 'length' | 'taken';

const startOf = (slot: Slot) => toMinutes(slot.start);
export const endOf = (slot: Slot) => startOf(slot) + slot.minutes;

export const activeResources = (config: SalonConfig): Resource[] =>
  config.resources.filter((r) => r.active).sort((a, b) => a.order - b.order);

export const isOpenDay = (date: string, settings: Settings): boolean =>
  settings.openWeekdays.includes(weekdayOf(date));

/** Every start time the salon uses, whether free or not. */
export function startTimes(settings: Settings): string[] {
  const times: string[] = [];
  const last = toMinutes(settings.lastStart);
  for (let m = toMinutes(settings.firstStart); m <= last; m += settings.startStepMinutes) times.push(toTime(m));
  return times;
}

/** Same day and shared time, on any resource. Touching bookings do not count. */
const sameTime = (a: Slot, b: Slot) => a.date === b.date && startOf(a) < endOf(b) && startOf(b) < endOf(a);

export const overlaps = (a: Slot, b: Slot): boolean => a.resourceId === b.resourceId && sameTime(a, b);

export const bookingsOn = (date: string, bookings: Booking[]): Booking[] =>
  bookings
    .filter((b) => b.status === 'booked' && b.date === date)
    .sort((a, b) => startOf(a) - startOf(b) || a.resourceId.localeCompare(b.resourceId));

const isTaken = (slot: Slot, bookings: Booking[], ignoreId?: string) =>
  bookings.some((b) => b.status === 'booked' && b.id !== ignoreId && overlaps(slot, b));

/** Start times that can be offered. `ignoreId` is the booking being moved. */
export function freeStarts(
  date: string,
  resource: Resource,
  bookings: Booking[],
  settings: Settings,
  ignoreId?: string,
): string[] {
  if (!isOpenDay(date, settings)) return [];
  return startTimes(settings).filter(
    (start) => !isTaken({ date, start, minutes: resource.slotMinutes, resourceId: resource.id }, bookings, ignoreId),
  );
}

export type Lane = { index: number; count: number };

/**
 * Bookings of one resource that overlap, which can happen when two devices book the same slot
 * without internet. Each one gets its own lane, so that both can be seen and tapped.
 */
export function clashLanes(date: string, resourceId: string, bookings: Booking[]): Map<string, Lane> {
  const day = bookingsOn(date, bookings).filter((b) => b.resourceId === resourceId);
  const lanes = new Map<string, Lane>();
  let group: Booking[] = [];
  const close = () => {
    if (group.length > 1) group.forEach((b, index) => lanes.set(b.id, { index, count: group.length }));
  };
  for (const booking of day) {
    if (group.some((b) => overlaps(b, booking))) group.push(booking);
    else {
      close();
      group = [booking];
    }
  }
  close();
  return lanes;
}

/** Days with overlapping bookings on one resource, earliest first. */
export function clashDays(bookings: Booking[]): string[] {
  const booked = bookings.filter((b) => b.status === 'booked');
  const days = new Set(booked.filter((b) => booked.some((o) => o.id !== b.id && overlaps(o, b))).map((b) => b.date));
  return [...days].sort();
}

export type Gap = { start: string; end: string };

/** Continuous free time that fits at least one booking. */
export function freeGaps(date: string, resource: Resource, bookings: Booking[], settings: Settings): Gap[] {
  const gaps: Gap[] = [];
  for (const start of freeStarts(date, resource, bookings, settings)) {
    const end = toTime(toMinutes(start) + resource.slotMinutes);
    const last = gaps.at(-1);
    if (last && toMinutes(start) <= toMinutes(last.end)) last.end = end;
    else gaps.push({ start, end });
  }
  return gaps;
}

/** Bookings on the other beds at the same time. A bed booked at 9:30 can meet two of them. */
export function otherBedBookings(
  slot: Slot,
  bookings: Booking[],
  resources: Resource[],
  ignoreId?: string,
): Booking[] {
  const beds = new Set(resources.filter((r) => r.kind === 'bed').map((r) => r.id));
  if (!beds.has(slot.resourceId)) return [];
  return bookingsOn(slot.date, bookings).filter(
    (b) => b.id !== ignoreId && b.resourceId !== slot.resourceId && beds.has(b.resourceId) && sameTime(slot, b),
  );
}

export const cleanName = (name: string): string => name.trim();

export const NOTE_MAX_LENGTH = 80;

export const cleanNote = (text: string): string => text.trim().slice(0, NOTE_MAX_LENGTH).trim();

/** The note of a day, or an empty text. */
export const noteOn = (date: string, notes: DayNote[]): string => notes.find((n) => n.date === date)?.text ?? '';

/** The first reason why a booking cannot be saved, or null. */
export function findProblem(booking: Booking, bookings: Booking[], config: SalonConfig): Problem | null {
  const { settings } = config;
  const resource = config.resources.find((r) => r.id === booking.resourceId && r.active);
  if (!cleanName(booking.clientName)) return 'name';
  if (!resource) return 'resource';
  if (!isOpenDay(booking.date, settings)) return 'closed';
  if (!startTimes(settings).includes(booking.start)) return 'start';
  if (booking.minutes !== resource.slotMinutes) return 'length';
  return isTaken(booking, bookings, booking.id) ? 'taken' : null;
}

/** First and last minute the calendar has to show. */
export function dayBounds(config: SalonConfig): { from: number; to: number } {
  const longest = Math.max(...activeResources(config).map((r) => r.slotMinutes));
  return { from: toMinutes(config.settings.firstStart), to: toMinutes(config.settings.lastStart) + longest };
}

/** The nearest open day, today included. */
export function nextOpenDay(date: string, settings: Settings): string {
  for (let i = 0; i < 7; i++) {
    const day = addDays(date, i);
    if (isOpenDay(day, settings)) return day;
  }
  return date;
}

/**
 * The days of a week to offer: open days only. A closed day still shows while it is selected or
 * has a booking, for example after an import, so that no booking is ever hidden.
 */
export function visibleDays(date: string, bookings: Booking[], settings: Settings): string[] {
  return weekOf(date).filter((d) => d === date || isOpenDay(d, settings) || bookingsOn(d, bookings).length > 0);
}

/** The same weekday some weeks away, or the first open day of that week if it is closed. */
export function stepWeek(date: string, weeks: number, settings: Settings): string {
  const target = addDays(date, weeks * 7);
  return isOpenDay(target, settings) ? target : nextOpenDay(weekOf(target)[0] as string, settings);
}
