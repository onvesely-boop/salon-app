import type { SheetData } from 'write-excel-file/browser';
import { endOf } from '../domain/rules';
import { toTime } from '../domain/time';
import type { Booking, Resource } from '../domain/types';
import { cs, formatTime } from '../i18n/cs';

/** All bookings, oldest first, cancelled ones included and marked. */
export function exportRows(bookings: Booking[], resources: Resource[]): SheetData {
  const place = (id: string) => resources.find((r) => r.id === id);
  const sorted = [...bookings].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.start.localeCompare(b.start) ||
      (place(a.resourceId)?.order ?? 0) - (place(b.resourceId)?.order ?? 0),
  );
  const text = (value: string) => ({ type: String, value });
  return [
    cs.excel.headers.map((value) => ({ type: String, value, fontWeight: 'bold' as const })),
    ...sorted.map((b) => [
      { type: Date, value: new Date(`${b.date}T00:00:00Z`), format: 'dd.mm.yyyy' },
      text(cs.excel.weekday(b.date)),
      text(formatTime(b.start)),
      text(formatTime(toTime(endOf(b)))),
      text(place(b.resourceId)?.name ?? b.resourceId),
      text(b.clientName),
      text(b.status === 'booked' ? cs.excel.booked : cs.excel.cancelled),
    ]),
  ];
}

export const sheetOptions = {
  sheet: cs.excel.sheet,
  columns: [12, 12, 8, 8, 14, 28, 12].map((width) => ({ width })),
  stickyRowsCount: 1,
};

export async function downloadExcel(bookings: Booking[], resources: Resource[], date: string): Promise<void> {
  // Loaded only when needed.
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  await writeExcelFile(exportRows(bookings, resources), sheetOptions).toFile(cs.excel.file(date));
}
