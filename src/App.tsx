import { useEffect, useRef, useState } from 'react';
import { DayGrid } from './components/DayGrid';
import { MessageBar } from './components/MessageBar';
import { SideBar, type Tab } from './components/SideBar';
import { WeekStrip } from './components/WeekStrip';
import { clashDays, cleanNote, nextOpenDay, noteOn } from './domain/rules';
import { wallClock, weekOf } from './domain/time';
import type { Booking, SalonConfig } from './domain/types';
import { downloadExcel } from './export/excel';
import { cs, formatDay, formatTime } from './i18n/cs';
import { BackupsScreen, type Account } from './screens/BackupsScreen';
import { DayPanel } from './screens/DayPanel';
import { DetailPanel } from './screens/DetailPanel';
import { FormPanel, type FormState } from './screens/FormPanel';
import { NotePanel } from './screens/NotePanel';
import { SavedScreen } from './screens/SavedScreen';
import type { BookingStore } from './store/BookingStore';
import { useBackupStatus, useBookings, useConfig, useDayNotes, useSyncState } from './store/hooks';

type View =
  | { kind: 'day' }
  | { kind: 'detail'; id: string }
  | { kind: 'form'; form: FormState }
  | { kind: 'note' }
  | { kind: 'saved'; booking: Booking; before: Booking | null };

type Message = { text: string; undo?: () => void };

const EMPTY_FORM: FormState = { editing: null, name: '', resourceId: null, start: null };

type Props = { store: BookingStore; account?: Account | null };

export function App({ store, account = null }: Props) {
  const config = useConfig(store);
  return config && <Salon store={store} account={account} config={config} />;
}

function Salon({ store, account, config }: { store: BookingStore; account: Account | null; config: SalonConfig }) {
  const { timeZone } = config.settings;
  const today = () => wallClock(new Date(), timeZone).date;
  /** Today, or the next open day when the salon is closed. */
  const startDay = () => nextOpenDay(today(), config.settings);
  const [tab, setTab] = useState<Tab>('calendar');
  const [date, setDate] = useState(startDay);
  const [view, setView] = useState<View>({ kind: 'day' });
  const [message, setMessage] = useState<Message | null>(null);
  const busy = useRef(false);

  const week = weekOf(date);
  const bookings = useBookings(store, week[0] as string, week[6] as string);
  // Watching everything ahead also keeps it on the device for times without internet.
  const [firstDay] = useState(today);
  const ahead = useBookings(store, firstDay, '9999-12-31');
  const notes = useDayNotes(store, week[0] as string, week[6] as string);
  useDayNotes(store, firstDay, '9999-12-31');
  const note = noteOn(date, notes ?? []);
  const backup = useBackupStatus(store);
  const sync = useSyncState(store);
  const place = (id: string) => config.resources.find((r) => r.id === id)?.name ?? id;

  useEffect(
    () => store.problems((p) => p === 'write' && setMessage({ text: cs.messages.writeRefused })),
    [store],
  );

  /** Runs one write at a time, so a double tap cannot save twice. */
  async function run(action: () => Promise<void>, failed: string) {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
    } catch (error) {
      console.error(error);
      setMessage({ text: failed });
    } finally {
      busy.current = false;
    }
  }

  function goTo(day: string) {
    setDate(day);
    setView((v) => (v.kind === 'form' ? { kind: 'form', form: { ...v.form, start: null } } : { kind: 'day' }));
  }

  function openForm(form: FormState) {
    setMessage(null);
    setView({ kind: 'form', form });
  }

  const save = (draft: Booking) =>
    run(async () => {
      const before = view.kind === 'form' ? view.form.editing : null;
      const booking = { ...draft, id: before?.id ?? crypto.randomUUID() };
      await store.save(booking);
      setMessage(null);
      setView({ kind: 'saved', booking, before });
    }, cs.messages.saveFailed);

  const cancel = (booking: Booking) =>
    run(async () => {
      await store.cancel(booking.id);
      setView({ kind: 'day' });
      setMessage({ text: cs.messages.cancelled(booking.clientName, formatTime(booking.start)), undo: () => restore(booking) });
    }, cs.messages.saveFailed);

  const restore = (previous: Booking) =>
    run(async () => {
      await store.restore(previous);
      setMessage(null);
      setDate(previous.date);
      setView({ kind: 'day' });
    }, cs.messages.saveFailed);

  const saveNote = (day: string, before: string, text: string) =>
    run(async () => {
      const after = cleanNote(text);
      if (after !== before) await store.saveDayNote(day, after);
      setDate(day);
      setView({ kind: 'day' });
      setMessage(
        before && after !== before
          ? { text: after ? cs.messages.noteChanged : cs.messages.noteRemoved, undo: () => undoNote(day, before) }
          : null,
      );
    }, cs.messages.saveFailed);

  const undoNote = (day: string, text: string) =>
    run(async () => {
      await store.saveDayNote(day, text);
      setMessage(null);
      setDate(day);
      setView({ kind: 'day' });
    }, cs.messages.saveFailed);

  const undoNew = (id: string) =>
    run(async () => {
      await store.cancel(id);
      setView({ kind: 'day' });
    }, cs.messages.saveFailed);

  const exportAll = () =>
    run(async () => {
      await downloadExcel(await store.allBookings(), config.resources, today());
      setMessage({ text: cs.messages.exported });
    }, cs.messages.exportFailed);

  const detail = view.kind === 'detail' ? bookings?.find((b) => b.id === view.id && b.status === 'booked') : undefined;
  const selectedId = view.kind === 'detail' ? view.id : view.kind === 'form' ? (view.form.editing?.id ?? null) : null;

  return (
    <div className="app">
      <SideBar
        tab={tab}
        sync={sync}
        kind={store.kind}
        onTab={(t) => {
          setTab(t);
          setView({ kind: 'day' });
          setMessage(null);
        }}
      />

      {tab === 'backups' && backup && (
        <BackupsScreen status={backup} timeZone={timeZone} kind={store.kind} account={account} onExport={exportAll} />
      )}

      {tab === 'calendar' && view.kind === 'saved' && (
        <SavedScreen
          booking={view.booking}
          changed={view.before !== null}
          place={place(view.booking.resourceId)}
          onDone={() => setView({ kind: 'day' })}
          onAnother={() => openForm(EMPTY_FORM)}
          onUndo={() => (view.before ? restore(view.before) : undoNew(view.booking.id))}
        />
      )}

      {tab === 'calendar' && view.kind !== 'saved' && (
        <>
          <main className="calendar">
            <div className="calendar-top">
              <h1>{formatDay(date)}</h1>
              <button className="button-today" onClick={() => goTo(startDay())}>{cs.calendar.today}</button>
            </div>
            <WeekStrip
              date={date}
              bookings={bookings}
              notes={notes}
              settings={config.settings}
              onDate={goTo}
              onNote={(day) => {
                setMessage(null);
                setDate(day);
                setView({ kind: 'note' });
              }}
            />
            {bookings && (
              <DayGrid
                date={date}
                bookings={bookings}
                config={config}
                selectedId={selectedId}
                onFree={(resourceId, start) =>
                  openForm({ ...(view.kind === 'form' ? view.form : EMPTY_FORM), resourceId, start })
                }
                onBooking={(id) => {
                  setMessage(null);
                  setView({ kind: 'detail', id });
                }}
              />
            )}
          </main>
          <aside className="panel">
            {view.kind === 'form' ? (
              <FormPanel
                form={view.form}
                date={date}
                bookings={bookings}
                config={config}
                onForm={(form) => setView({ kind: 'form', form })}
                onSave={save}
                onClose={() => setView({ kind: 'day' })}
              />
            ) : view.kind === 'note' ? (
              <NotePanel
                key={date}
                date={date}
                note={note}
                onSave={(text) => saveNote(date, note, text)}
                onClose={() => setView({ kind: 'day' })}
              />
            ) : detail ? (
              <DetailPanel
                booking={detail}
                place={place(detail.resourceId)}
                onChange={() =>
                  openForm({ editing: detail, name: detail.clientName, resourceId: detail.resourceId, start: detail.start })
                }
                onCancel={() => cancel(detail)}
                onBack={() => setView({ kind: 'day' })}
              />
            ) : (
              bookings && (
                <DayPanel
                  date={date}
                  bookings={bookings}
                  note={note}
                  config={config}
                  clashDay={clashDays(ahead ?? [])[0] ?? null}
                  onNew={() => openForm(EMPTY_FORM)}
                  onDate={goTo}
                />
              )
            )}
          </aside>
        </>
      )}

      {message && (
        <MessageBar
          text={message.text}
          onUndo={message.undo}
          onClose={() => setMessage(null)}
        />
      )}
    </div>
  );
}
