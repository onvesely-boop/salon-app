import type { BackupStatus } from './types';

const STALE_AFTER_MS = 48 * 3_600_000;

export type BackupHealth = 'none' | 'stale' | 'ok';

export function backupHealth(status: BackupStatus, now: Date): BackupHealth {
  const last = status.copies[0];
  if (!last) return 'none';
  return now.getTime() - new Date(last.at).getTime() > STALE_AFTER_MS ? 'stale' : 'ok';
}
