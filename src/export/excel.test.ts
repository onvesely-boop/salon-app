import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import writeExcelFile from 'write-excel-file/node';
import { defaultConfig } from '../domain/defaults';
import type { Booking } from '../domain/types';
import { exportRows, sheetOptions } from './excel';

const base: Booking = {
  id: 'a', date: '2027-01-12', start: '09:00', minutes: 60, resourceId: 'bed-2', clientName: 'Žofie Ř.',
  status: 'booked', updatedAt: '', updatedBy: '',
};
const bookings: Booking[] = [
  { ...base, id: 'b', date: '2027-01-13' },
  { ...base, id: 'c', status: 'cancelled', clientName: '=1+1' },
  { ...base, id: 'd', resourceId: 'bed-1' },
];

it('sorts bookings and marks cancelled ones', () => {
  const rows = exportRows(bookings, defaultConfig.resources).slice(1);
  const values = rows.map((r) => r?.slice(1).map((c) => (c as { value: string }).value));
  expect(values).toEqual([
    ['Úterý', '9:00', '10:00', 'Lehátko 1', 'Žofie Ř.', 'Platí'],
    ['Úterý', '9:00', '10:00', 'Lehátko 2', '=1+1', 'Zrušeno'],
    ['Středa', '9:00', '10:00', 'Lehátko 2', 'Žofie Ř.', 'Platí'],
  ]);
});

it('writes a real file with the right day and plain text names', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'salon-'));
  try {
    const file = join(dir, 'x.xlsx');
    await writeExcelFile(exportRows(bookings, defaultConfig.resources), sheetOptions).toFile(file);
    const read = (name: string) => execFileSync('unzip', ['-p', file, name], { encoding: 'utf8' });
    const sheet = read('xl/worksheets/sheet1.xml');
    expect(sheet).toContain('<v>46399</v>'); // 12 January 2027
    expect(sheet).not.toContain('<f>');
    expect(sheet + read('xl/sharedStrings.xml')).toContain('Žofie Ř.');
  } finally {
    rmSync(dir, { recursive: true });
  }
});
