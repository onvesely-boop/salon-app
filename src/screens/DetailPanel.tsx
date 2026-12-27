import { endOf } from '../domain/rules';
import { toTime } from '../domain/time';
import type { Booking } from '../domain/types';
import { cs, formatRange } from '../i18n/cs';

type Props = { booking: Booking; place: string; onChange: () => void; onCancel: () => void; onBack: () => void };

export function DetailPanel({ booking, place, onChange, onCancel, onBack }: Props) {
  return (
    <>
      <section className="card detail">
        <h2>{booking.clientName}</h2>
        <div className="detail-place">{place}</div>
        <div className="detail-time">{formatRange(booking.start, toTime(endOf(booking)))}</div>
      </section>
      <button className="button-dark" onClick={onChange}>{cs.detail.change}</button>
      <button className="button-cancel" onClick={onCancel}>{cs.detail.cancel}</button>
      <div className="spacer" />
      <button className="button-link" onClick={onBack}>{cs.detail.back}</button>
    </>
  );
}
