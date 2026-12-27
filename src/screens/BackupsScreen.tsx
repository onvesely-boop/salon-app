import { useState } from 'react';
import { Icon } from '../components/Icon';
import { backupHealth } from '../domain/backup';
import { addDays, wallClock } from '../domain/time';
import type { BackupStatus } from '../domain/types';
import { cs, formatDay } from '../i18n/cs';
import type { DataKind } from '../store/BookingStore';

export type Account = { email: string; signOut: () => void };

type Props = {
  status: BackupStatus;
  timeZone: string;
  kind: DataKind;
  account: Account | null;
  onExport: () => void;
};

export function BackupsScreen({ status, timeZone, kind, account, onExport }: Props) {
  const [asking, setAsking] = useState(false);
  const now = new Date();
  const today = wallClock(now, timeZone).date;
  const health = backupHealth(status, now);
  const copies = status.copies.map((c) => ({ ...c, ...wallClock(new Date(c.at), timeZone) }));
  const last = copies[0];
  const when =
    last &&
    (last.date === today
      ? cs.backups.today(last.time)
      : last.date === addDays(today, -1)
        ? cs.backups.yesterday(last.time)
        : cs.backups.earlier(formatDay(last.date), last.time));

  return (
    <main className="backups">
      <header className={`backups-top is-${health}`}>
        <Icon name={health === 'ok' ? 'shield' : 'warning'} size={132} />
        <div>
          {kind !== 'live' && <div className="sample-mark">{cs.backups[kind]}</div>}
          <h1>{health === 'ok' ? cs.backups.safe : cs.backups[health]}</h1>
          <p>
            {when && `${cs.backups.last(when)} `}
            {health === 'ok' ? cs.backups.nextTonight : cs.backups.callSon}
          </p>
        </div>
      </header>
      <div className="backups-body">
        <section className="copies">
          <h2>{cs.backups.recent}</h2>
          {copies.map((c) => (
            <div key={c.at} className="copy">
              <Icon name="check" size={24} />
              <span className="copy-day">{cs.backups.copy(formatDay(c.date), c.time)}</span>
              <span>{cs.backups.bookings(c.bookings)}</span>
            </div>
          ))}
        </section>
        <section className="backups-side">
          <button className="button-dark button-export" onClick={onExport}>{cs.backups.export}</button>
          <p>{cs.backups.exportHelp}</p>
          <div className="backups-wrong">
            <strong>{cs.backups.wrongTitle}</strong>
            <br />
            {cs.backups.wrongText}
          </div>
          <p className="quiet">{cs.backups.version(__APP_VERSION__)}</p>
          {account && (
            <div className="account">
              <span className="quiet">{cs.account.signedIn(account.email)}</span>
              {asking ? (
                <>
                  <strong>{cs.account.really}</strong>
                  <div className="account-buttons">
                    <button className="button-outline" onClick={() => setAsking(false)}>{cs.account.stay}</button>
                    <button className="button-cancel" onClick={account.signOut}>{cs.account.signOut}</button>
                  </div>
                </>
              ) : (
                <button className="button-link" onClick={() => setAsking(true)}>{cs.account.signOut}</button>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
