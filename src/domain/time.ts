// Wall-clock dates and times. Calendar arithmetic runs in UTC, which has no clock changes.

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

export function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

export const toTime = (minutes: number): string => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

const utc = (date: string) => new Date(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number): string =>
  new Date(utc(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);

/** Monday = 1, Sunday = 7. */
export const weekdayOf = (date: string): number => utc(date).getUTCDay() || 7;

export const dayOfMonth = (date: string): number => utc(date).getUTCDate();

/** January = 0. */
export const monthIndex = (date: string): number => utc(date).getUTCMonth();

export function weekOf(date: string): string[] {
  const monday = addDays(date, 1 - weekdayOf(date));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** The wall-clock date and time in a zone at a given instant. */
export function wallClock(instant: Date, timeZone: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}
