import type { SalonConfig } from './types';

export const defaultConfig: SalonConfig = {
  resources: [
    { id: 'bed-1', name: 'Lehátko 1', kind: 'bed', slotMinutes: 60, order: 1, active: true },
    { id: 'bed-2', name: 'Lehátko 2', kind: 'bed', slotMinutes: 60, order: 2, active: true },
    { id: 'solarium', name: 'Solárium', kind: 'solarium', slotMinutes: 30, order: 3, active: true },
  ],
  settings: {
    timeZone: 'Europe/Prague',
    openWeekdays: [1, 2, 3, 4, 5],
    firstStart: '07:00',
    lastStart: '18:00',
    startStepMinutes: 30,
  },
};
