import { activeResources, bookingsOn, isOpenDay } from '../domain/rules';
import type { Booking, SalonConfig } from '../domain/types';
import { cs, formatDay, formatTime } from '../i18n/cs';

type Props = {
  date: string;
  bookings: Booking[];
  note: string;
  config: SalonConfig;
  clashDay: string | null;
  onNew: () => void;
  onDate: (date: string) => void;
};

export function DayPanel({ date, bookings, note, config, clashDay, onNew, onDate }: Props) {
  const day = bookingsOn(date, bookings);
  const first = day[0];
  const name = (id: string) => config.resources.find((r) => r.id === id)?.name;
  return (
    <>
      <button className="button-main button-new" onClick={onNew}>{cs.day.newBooking}</button>
      <section className="card first">
        <div className="quiet">{cs.day.first}</div>
        <div className="first-time">
          {first ? formatTime(first.start) : isOpenDay(date, config.settings) ? cs.day.nobody : cs.day.closed}
        </div>
        {first && <div className="first-name">{first.clientName}</div>}
        {first && <div>{name(first.resourceId)}</div>}
      </section>
      <section className="card counts">
        {activeResources(config).map((r) => (
          <div key={r.id} className="count">
            <span className={`count-color color-${r.id}`} />
            <span className="count-name">{r.name}</span>
            <strong>{day.filter((b) => b.resourceId === r.id).length}</strong>
          </div>
        ))}
      </section>
      {note && (
        <section className="card day-note">
          <div className="quiet">{cs.note.title}</div>
          <div>{note}</div>
        </section>
      )}
      {clashDay ? (
        <section className="clash-notice" role="alert">
          <strong>{cs.day.clashTitle}</strong>
          <span>{cs.day.clashText(formatDay(clashDay))}</span>
          {clashDay !== date && <button onClick={() => onDate(clashDay)}>{cs.day.clashShow}</button>}
        </section>
      ) : (
        <p className="help">{cs.day.help}</p>
      )}
    </>
  );
}
