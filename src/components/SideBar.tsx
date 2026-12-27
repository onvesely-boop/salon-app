import { cs } from '../i18n/cs';
import type { DataKind, SyncState } from '../store/BookingStore';
import { Icon } from './Icon';

export type Tab = 'calendar' | 'backups';

type Props = { tab: Tab; onTab: (tab: Tab) => void; sync: SyncState; kind: DataKind };

export function SideBar({ tab, onTab, sync, kind }: Props) {
  return (
    <nav className="side" aria-label={cs.nav.label}>
      {(['calendar', 'backups'] as const).map((t) => (
        <button key={t} className="side-tab" aria-pressed={t === tab} onClick={() => onTab(t)}>
          <Icon name={t === 'calendar' ? 'calendar' : 'shield'} size={30} />
          {cs.nav[t]}
        </button>
      ))}
      <div className="side-sync" role="status">
        <Icon name={sync === 'saved' ? 'check' : 'waiting'} size={26} />
        <strong>{cs.sync[sync]}</strong>
        {kind !== 'live' && <span>{cs.sync[kind]}</span>}
      </div>
    </nav>
  );
}
