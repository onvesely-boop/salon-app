import { bookingsOn, clashDays, isOpenDay } from '../domain/rules';
import { addDays, weekOf } from '../domain/time';
import type { Booking, Settings } from '../domain/types';
import { cs, formatShortDay } from '../i18n/cs';

type Props = { date: string; bookings: Booking[] | null; settings: Settings; onDate: (date: string) => void };

export function WeekStrip({ date, bookings, settings, onDate }: Props) {
  const clashes = clashDays(bookings ?? []);
  return (
    <div className="week">
      <button className="week-step" aria-label={cs.calendar.previousWeek} onClick={() => onDate(addDays(date, -7))}>
        ‹
      </button>
      {weekOf(date).map((day) => {
        const open = isOpenDay(day, settings);
        const count = bookings ? bookingsOn(day, bookings).length : null;
        // A booking on a closed day must not stay hidden, for example after an import.
        const clash = clashes.includes(day);
        const label = clash ? cs.calendar.clash : !open && !count ? cs.calendar.closed : count === null ? '' : cs.calendar.clients(count);
        return (
          <button
            key={day}
            className={`week-day${open ? '' : ' is-closed'}${clash ? ' is-clash' : ''}`}
            aria-pressed={day === date}
            onClick={() => onDate(day)}
          >
            <strong>{formatShortDay(day)}</strong>
            <span>{label}</span>
          </button>
        );
      })}
      <button className="week-step" aria-label={cs.calendar.nextWeek} onClick={() => onDate(addDays(date, 7))}>
        ›
      </button>
    </div>
  );
}
