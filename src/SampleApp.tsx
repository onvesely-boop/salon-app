import { useState } from 'react';
import { App } from './App';
import { defaultConfig } from './domain/defaults';
import { MemoryStore } from './store/MemoryStore';
import { sampleBackup, sampleBookings } from './store/sampleData';

/** Invented data, no login and no internet. For tests: `npm run dev:sample`. */
export function SampleApp() {
  const [store] = useState(() => {
    const now = new Date();
    return new MemoryStore({ config: defaultConfig, bookings: sampleBookings(now), backup: sampleBackup(now) });
  });
  return <App store={store} />;
}
