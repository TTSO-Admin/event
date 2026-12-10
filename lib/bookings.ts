// lib/bookings.ts
import { readRows } from './sheets';
import type { ModuleDef } from './modules';

export interface BookingRecord {
  rowNumber: number;
  id: string;
  createdAt: string;
  email: string;
  name: string;
  status: string;
  data: Record<string, string>;
}

export function bookingHeader(mod: ModuleDef): string[] {
  return ['id', 'createdAt', 'email', 'name', 'status', ...mod.fields.map((f) => f.key)];
}

export async function listBookings(mod: ModuleDef): Promise<BookingRecord[]> {
  const rows = await readRows(mod.sheetName);
  const out: BookingRecord[] = [];

  rows.forEach((r, i) => {
    if (i === 0) return;
    if (!r || r.every((c) => !c)) return;

    const data: Record<string, string> = {};
    mod.fields.forEach((f, idx) => {
      data[f.key] = r[5 + idx] ?? '';
    });

    out.push({
      rowNumber: i + 1,
      id: r[0] ?? '',
      createdAt: r[1] ?? '',
      email: r[2] ?? '',
      name: r[3] ?? '',
      status: r[4] || 'pending',
      data,
    });
  });

  return out;
}