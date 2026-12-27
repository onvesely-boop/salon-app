import { useEffect, useState } from 'react';
import type { BackupStatus, Booking, SalonConfig } from '../domain/types';
import type { BookingStore, SyncState } from './BookingStore';

export function useConfig(store: BookingStore): SalonConfig | null {
  const [config, setConfig] = useState<SalonConfig | null>(null);
  useEffect(() => store.watchConfig(setConfig), [store]);
  return config;
}

/** Null until the bookings of exactly this range have arrived, so old data never looks like free time. */
export function useBookings(store: BookingStore, from: string, to: string): Booking[] | null {
  const [loaded, setLoaded] = useState<{ key: string; bookings: Booking[] } | null>(null);
  const key = `${from}/${to}`;
  useEffect(() => store.watchRange(from, to, (bookings) => setLoaded({ key, bookings })), [store, from, to, key]);
  return loaded?.key === key ? loaded.bookings : null;
}

export function useBackupStatus(store: BookingStore): BackupStatus | null {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  useEffect(() => store.watchBackupStatus(setStatus), [store]);
  return status;
}

export function useSyncState(store: BookingStore): SyncState {
  const [state, setState] = useState<SyncState>('saving');
  useEffect(() => store.syncState(setState), [store]);
  return state;
}
