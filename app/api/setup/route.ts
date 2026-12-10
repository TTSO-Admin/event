// app/api/setup/route.ts
import { NextResponse } from 'next/server';
import { MODULES } from '@/lib/modules';
import { bookingHeader } from '@/lib/bookings';
import { ensureSheet } from '@/lib/sheets';

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!process.env.SETUP_KEY || url.searchParams.get('key') !== process.env.SETUP_KEY) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const created: string[] = [];
  for (const mod of MODULES) {
    await ensureSheet(mod.sheetName, bookingHeader(mod));
    created.push(mod.sheetName);
  }
  return NextResponse.json({ ok: true, sheets: created });
}