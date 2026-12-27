export type Resource = {
  id: string;
  name: string;
  kind: 'bed' | 'solarium';
  slotMinutes: number;
  order: number;
  active: boolean;
};

/** Dates and times are salon wall-clock values, never UTC. */
export type Booking = {
  id: string;
  date: string; // '2027-01-12'
  start: string; // '09:30'
  minutes: number; // copied from the resource when saved
  resourceId: string;
  clientName: string;
  status: 'booked' | 'cancelled';
  updatedAt: string; // ISO timestamp
  updatedBy: string;
};

export type HistoryEntry = {
  id: string;
  bookingId: string;
  before: Booking | null;
  after: Booking;
  at: string;
  by: string;
};

export type Settings = {
  timeZone: string;
  openWeekdays: number[]; // Monday = 1
  firstStart: string;
  lastStart: string;
  startStepMinutes: number;
};

export type SalonConfig = { resources: Resource[]; settings: Settings };

export type BackupCopy = { at: string; bookings: number }; // at: ISO timestamp
export type BackupStatus = { copies: BackupCopy[] }; // newest first
