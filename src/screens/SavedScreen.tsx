import { endOf } from '../domain/rules';
import { toTime } from '../domain/time';
import type { Booking } from '../domain/types';
import { cs, formatDay, formatRange } from '../i18n/cs';

type Props = {
  booking: Booking;
  changed: boolean;
  place: string;
  onDone: () => void;
  onAnother: () => void;
  onUndo: () => void;
};

export function SavedScreen({ booking, changed, place, onDone, onAnother, onUndo }: Props) {
  return (
    <main className="saved">
      <div className="saved-title" role="status">
        <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
          <circle cx="42" cy="42" r="42" fill="#4a1a40" />
          <path d="M23 43l13 13 25-28" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1>{changed ? cs.saved.changed : cs.saved.created}</h1>
      </div>
      <section className="saved-card">
        <div className={`saved-place color-${booking.resourceId}`}>{place}</div>
        <div className="saved-body">
          <div className="saved-big">{booking.clientName}</div>
          <div className="saved-day">{formatDay(booking.date)}</div>
          <div className="saved-big">{formatRange(booking.start, toTime(endOf(booking)))}</div>
        </div>
      </section>
      <div className="saved-buttons">
        <button className="button-main" onClick={onDone}>{cs.saved.done}</button>
        <button className="button-outline" onClick={onAnother}>{cs.saved.another}</button>
      </div>
      <button className="button-link" onClick={onUndo}>{cs.undo}</button>
    </main>
  );
}
