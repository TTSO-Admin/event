// app/api/booking/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';
import { getModuleByKey, STATUS_OPTIONS } from '@/lib/modules';
import { appendRow, updateCell } from '@/lib/sheets';
import { verifyAdminToken } from '@/lib/adminAuth';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const mod = getModuleByKey(body.moduleKey);
  if (!mod) return NextResponse.json({ error: 'invalid module' }, { status: 400 });

  for (const f of mod.fields) {
    if (f.required && !String(body.data?.[f.key] ?? '').trim()) {
      return NextResponse.json({ error: `missing field: ${f.key}` }, { status: 400 });
    }
  }

  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
  const createdAt = new Date().toISOString();

  const row = [
    id,
    createdAt,
    session.user.email,
    session.user.name || '',
    'pending',
    ...mod.fields.map((f) => {
      const v = body.data?.[f.key];
      if (Array.isArray(v)) return v.join('; ');
      return String(v ?? '');
    }),
  ];

  await appendRow(mod.sheetName, row);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const mod = getModuleByKey(body.moduleKey);
  if (!mod) return NextResponse.json({ error: 'invalid module' }, { status: 400 });

  const token = cookies().get(`admin_${mod.key}`)?.value;
  if (!verifyAdminToken(token, mod.key)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const allowed = STATUS_OPTIONS.map((s) => s.value);
  if (!allowed.includes(body.status)) {
    return NextResponse.json({ error: 'invalid status' }, { status: 400 });
  }
  if (!Number.isInteger(body.rowNumber) || body.rowNumber < 2) {
    return NextResponse.json({ error: 'invalid row' }, { status: 400 });
  }

  await updateCell(mod.sheetName, body.rowNumber, 'E', body.status);
  return NextResponse.json({ ok: true });
}