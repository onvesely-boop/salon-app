import { activeResources, cleanName, findProblem, freeStarts, isOpenDay, otherBedBookings } from '../domain/rules';
import type { Booking, SalonConfig } from '../domain/types';
import { cs, formatDay, formatTime } from '../i18n/cs';

export type FormState = {
  /** The booking being changed, or null for a new one. */
  editing: Booking | null;
  name: string;
  resourceId: string | null;
  start: string | null;
};

type Props = {
  form: FormState;
  date: string;
  bookings: Booking[] | null; // null while loading
  config: SalonConfig;
  onForm: (form: FormState) => void;
  onSave: (draft: Booking) => void;
  onClose: () => void;
};

export function FormPanel({ form, date, bookings, config, onForm, onSave, onClose }: Props) {
  const { settings, resources } = config;
  const resource = resources.find((r) => r.id === form.resourceId);
  const open = isOpenDay(date, settings);
  const times = resource && bookings ? freeStarts(date, resource, bookings, settings, form.editing?.id) : [];
  const draft: Booking = {
    id: form.editing?.id ?? '',
    date,
    start: form.start ?? '',
    minutes: resource?.slotMinutes ?? 0,
    resourceId: resource?.id ?? '',
    clientName: cleanName(form.name),
    status: 'booked',
    updatedAt: '',
    updatedBy: '',
  };
  const problem = bookings ? findProblem(draft, bookings, config) : 'start';
  const others = problem || !bookings ? [] : otherBedBookings(draft, bookings, resources, draft.id);
  const title = !open
    ? cs.form.closed
    : !resource || !bookings
      ? ''
      : times.length
        ? cs.form.when(formatDay(date))
        : cs.form.full;

  return (
    <>
      <div className="form-top">
        <h2>{form.editing ? cs.form.changeTitle : cs.form.newTitle}</h2>
        <button className="button-link" onClick={onClose}>{cs.form.close}</button>
      </div>
      <div className="field">
        <label htmlFor="name">{cs.form.who}</label>
        <input
          id="name"
          value={form.name}
          placeholder={cs.form.namePlaceholder}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => onForm({ ...form, name: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </div>
      <div className="form-scroll">
        <div className="field" role="group" aria-label={cs.form.where}>
          <div className="field-label">{cs.form.where}</div>
          <div className="choices choices-place">
            {activeResources(config).map((r) => (
              <button
                key={r.id}
                className="choice"
                aria-pressed={r.id === form.resourceId}
                onClick={() => onForm({ ...form, resourceId: r.id })}
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>
        <div className="field" role="group" aria-label={title || undefined}>
          <div className="form-when">
            <span className="field-label">{title}</span>
            {resource && open && <span>{cs.form.length(resource.slotMinutes)}</span>}
          </div>
          <div className="choices choices-time">
            {times.map((time) => (
              <button
                key={time}
                className="choice"
                aria-pressed={time === form.start}
                onClick={() => onForm({ ...form, start: time })}
              >
                {formatTime(time)}
              </button>
            ))}
          </div>
        </div>
      </div>
      {others.length > 0 && (
        <div className="notice" role="status">{cs.form.bedsNotice(others.map((b) => b.clientName))}</div>
      )}
      <button className="button-main button-save" aria-disabled={problem !== null} onClick={() => !problem && onSave(draft)}>
        <span>{problem ? cs.form.missing[problem] : cs.form.save(formatTime(draft.start), draft.clientName)}</span>
      </button>
    </>
  );
}
