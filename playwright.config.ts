import { defineConfig } from '@playwright/test';

const tablet = { hasTouch: true, locale: 'cs-CZ', timezoneId: 'Europe/Prague' };
const url = (port: number) => `http://localhost:${port}/salon-app/`;
const serve = (mode: string, port: number) => ({
  command: `npx vite build --mode ${mode} --outDir dist-${mode} && npx vite preview --outDir dist-${mode} --port ${port} --strictPort --bypass-lock`,
  url: url(port),
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: true,
  use: { trace: 'retain-on-failure' },
  projects: [
    // Invented data in memory
    { name: 'full-screen', testMatch: 'salon.spec.ts', use: { ...tablet, baseURL: url(4179), viewport: { width: 1280, height: 854 } } },
    { name: 'browser-bars', testMatch: 'salon.spec.ts', use: { ...tablet, baseURL: url(4179), viewport: { width: 1280, height: 740 } } },
    // Login, Firestore and offline mode against the local emulators
    { name: 'online', testMatch: 'online.spec.ts', use: { ...tablet, baseURL: url(4180), viewport: { width: 1280, height: 740 } } },
  ],
  webServer: [serve('sample', 4179), serve('emulator', 4180)],
});
