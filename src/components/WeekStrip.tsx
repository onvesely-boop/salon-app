import { bookingsOn, clashDays, isOpenDay, noteOn, stepWeek, visibleDays } from '../domain/rules';
import type { Booking, DayNote, Settings } from '../domain/types';
import { cs, formatShortDay } from '../i18n/cs';

type Props = {
  date: string;
  bookings: Booking[] | null;
  notes: DayNote[] | null; // null while loading
  settings: Settings;
  onDate: (date: string) => void;
  onNote: (date: string) => void;
};

export function WeekStrip({ date, bookings, notes, settings, onDate, onNote }: Props) {
  const clashes = clashDays(bookings ?? []);
  return (
    <div className="week">
      <button className="week-step" aria-label={cs.calendar.previousWeek} onClick={() => onDate(stepWeek(date, -1, settings))}>
        ‹
      </button>
      {visibleDays(date, bookings ?? [], settings).map((day) => {
        const open = isOpenDay(day, settings);
        const count = bookings ? bookingsOn(day, bookings).length : null;
        const clash = clashes.includes(day);
        const label = clash ? cs.calendar.clash : !open && !count ? cs.calendar.closed : count === null ? '' : cs.calendar.clients(count);
        const note = noteOn(day, notes ?? []);
        return (
          <div key={day} className={`week-cell${day === date ? ' is-selected' : ''}`}>
          <button
            className={`week-day${open ? '' : ' is-closed'}${clash ? ' is-clash' : ''}`}
            aria-pressed={day === date}
            onClick={() => onDate(day)}
          >
            <strong>{formatShortDay(day)}</strong>
            <span>{label}</span>
          </button>
          <button
            className={`week-note${note ? '' : ' is-empty'}`}
            aria-label={note ? cs.calendar.noteAt(formatShortDay(day), note) : cs.calendar.addNoteAt(formatShortDay(day))}
            disabled={!notes}
            onClick={() => onNote(day)}
          >
            <span>{note || (notes && cs.calendar.addNote)}</span>
          </button>
          </div>
        );
      })}
      <button className="week-step" aria-label={cs.calendar.nextWeek} onClick={() => onDate(stepWeek(date, 1, settings))}>
        ›
      </button>
    </div>
  );
}
