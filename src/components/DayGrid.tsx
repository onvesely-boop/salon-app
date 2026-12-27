import type { CSSProperties } from 'react';
import { activeResources, bookingsOn, clashLanes, dayBounds, endOf, freeGaps } from '../domain/rules';
import { toMinutes, toTime } from '../domain/time';
import type { Booking, SalonConfig } from '../domain/types';
import { cs, formatRange, formatTime } from '../i18n/cs';

type Props = {
  date: string;
  bookings: Booking[];
  config: SalonConfig;
  selectedId: string | null;
  onFree: (resourceId: string, start: string) => void;
  onBooking: (id: string) => void;
};

export function DayGrid({ date, bookings, config, selectedId, onFree, onBooking }: Props) {
  const resources = activeResources(config);
  const { from, to } = dayBounds(config);
  const day = bookingsOn(date, bookings);
  const percent = (minutes: number) => `${(minutes / (to - from)) * 100}%`;
  const place = (start: string, minutes: number): CSSProperties => ({
    top: percent(toMinutes(start) - from),
    height: percent(minutes),
  });
  const hours = Array.from({ length: Math.ceil((to - from) / 60) }, (_, i) => from + i * 60);

  return (
    <>
      <div className="grid-heads">
        {resources.map((r) => (
          <div key={r.id} className={`grid-head color-${r.id}`}>{r.name}</div>
        ))}
      </div>
      <div className="grid-scroll">
        <div className="grid">
          {hours.map((m) => (
            <div key={m} className="grid-hour" style={{ top: percent(m - from) }}>{formatTime(toTime(m))}</div>
          ))}
          {resources.map((r) => {
            const lanes = clashLanes(date, r.id, bookings);
            return (
            <div key={r.id} className="grid-column">
              {freeGaps(date, r, bookings, config.settings).map((gap) => {
                const range = formatRange(gap.start, gap.end);
                return (
                  <button
                    key={gap.start}
                    className="gap"
                    style={place(gap.start, toMinutes(gap.end) - toMinutes(gap.start))}
                    aria-label={cs.calendar.freeAt(r.name, range)}
                    onClick={() => onFree(r.id, gap.start)}
                  >
                    <span>{cs.calendar.free(range)}</span>
                  </button>
                );
              })}
              {day.filter((b) => b.resourceId === r.id).map((b) => {
                const range = formatRange(b.start, toTime(endOf(b)));
                const short = b.minutes < 60;
                const lane = lanes.get(b.id);
                const label = cs.calendar.bookingAt(r.name, range, b.clientName);
                const width = lane && { left: `${(lane.index / lane.count) * 100}%`, width: `${100 / lane.count}%` };
                return (
                  <button
                    key={b.id}
                    className={`block color-${r.id}${short ? ' is-short' : ''}${lane ? ' is-clash' : ''}`}
                    style={{ ...place(b.start, b.minutes), ...width }}
                    aria-pressed={b.id === selectedId}
                    aria-label={lane ? cs.calendar.clashAt(label) : label}
                    onClick={() => onBooking(b.id)}
                  >
                    <span className="block-body">
                      <span className="block-time">{short ? formatTime(b.start) : range}</span>
                      <span className="block-name">{b.clientName}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
