import { describe, expect, it } from 'vitest';
import { cs, formatDay, formatRange, formatShortDay } from './cs';

describe('Czech wording', () => {
  it('writes dates and times', () => {
    expect(formatDay('2027-01-12')).toBe('Úterý 12. ledna');
    expect(formatDay('2026-12-31')).toBe('Čtvrtek 31. prosince');
    expect(formatShortDay('2027-01-17')).toBe('Ne 17.');
    expect(formatRange('09:00', '10:00')).toBe('9:00 až 10:00');
  });
  it('uses the right plurals', () => {
    expect([0, 1, 2, 4, 5, 22].map(cs.calendar.clients)).toEqual([
      'volno', '1 klient', '2 klienti', '4 klienti', '5 klientů', '22 klientů',
    ]);
    expect([1, 3, 412].map(cs.backups.bookings)).toEqual(['1 rezervace', '3 rezervace', '412 rezervací']);
  });
  it('names one or two clients in the notice', () => {
    expect(cs.form.bedsNotice(['Anna P.'])).toBe('Pozor, ve stejnou dobu je na druhém lehátku Anna P.');
    expect(cs.form.bedsNotice(['Anna P.', 'Marta S.'])).toContain('jsou na druhém lehátku Anna P. a Marta S.');
  });
  it('picks v or ve', () => {
    expect(['02:14', '05:00', '12:00', '21:05'].map(cs.backups.today)).toEqual([
      'dnes ve 2:14', 'dnes v 5:00', 'dnes ve 12:00', 'dnes ve 21:05',
    ]);
  });
});
