// app/api/admin/login/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';
import { getModuleByKey } from '@/lib/modules';
import { signAdminToken, ADMIN_TOKEN_MAX_AGE } from '@/lib/adminAuth';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { moduleKey, password } = await req.json();
  const mod = getModuleByKey(moduleKey);
  if (!mod) return NextResponse.json({ error: 'invalid module' }, { status: 400 });

  const expected = process.env[mod.passwordEnv];
  if (!expected || password !== expected) {
    return NextResponse.json({ error: 'invalid password' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(`admin_${mod.key}`, signAdminToken(mod.key), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_TOKEN_MAX_AGE,
  });
  return res;
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const moduleKey = url.searchParams.get('moduleKey') || '';
  const mod = getModuleByKey(moduleKey);
  const res = NextResponse.json({ ok: true });
  if (mod) res.cookies.set(`admin_${mod.key}`, '', { path: '/', maxAge: 0 });
  return res;
}