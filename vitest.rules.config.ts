import { defineConfig } from 'vitest/config';

// Needs the Firestore emulator. `npm run e2e` starts it.
export default defineConfig({ test: { include: ['rules/**/*.test.ts'], fileParallelism: false } });
