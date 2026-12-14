// app/api/booking/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';
import { getModuleByKey, STATUS_OPTIONS } from '@/lib/modules';
import { appendRow, updateCell, readRows } from '@/lib/sheets';
import { verifyAdminToken } from '@/lib/adminAuth';
import { cookies } from 'next/headers';

// 批量寫入多行
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json();
  const mod = getModuleByKey(body.moduleKey);
  if (!mod) return NextResponse.json({ error: 'invalid module' }, { status: 400 });

  const { name, email, eventName, urgentReason, attendees, records } = body.data;

  if (!Array.isArray(records) || records.length === 0) {
    return NextResponse.json({ error: 'no records to submit' }, { status: 400 });
  }

  for (const r of records) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
    const createdAt = new Date().toISOString();
    
    const row = [
      id, createdAt, session.user.email, session.user.name || '', 'pending',
      name, email, eventName, urgentReason,
      JSON.stringify(r.entry), // 只存單一時隙
      attendees || '',
      JSON.stringify(r.groups || []), // 只存該時隙的群組
      '' // remarks
    ];
    await appendRow(mod.sheetName, row);
  }

  return NextResponse.json({ ok: true });
}

// 更新單行 (編輯)
export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json();
  const mod = getModuleByKey(body.moduleKey);
  if (!mod) return NextResponse.json({ error: 'invalid module' }, { status: 400 });

  const rows = await readRows(mod.sheetName);
  const rowData = rows[body.rowNumber - 1];
  if (!rowData || rowData[2].toLowerCase() !== session.user.email.toLowerCase()) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  await updateCell(mod.sheetName, body.rowNumber, 'J', JSON.stringify(body.entry));
  await updateCell(mod.sheetName, body.rowNumber, 'L', JSON.stringify(body.groups || []));
  await updateCell(mod.sheetName, body.rowNumber, 'E', 'pending');

  return NextResponse.json({ ok: true });
}

// 管理員更新狀態
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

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

  await updateCell(mod.sheetName, body.rowNumber, 'E', body.status);
  return NextResponse.json({ ok: true });
}