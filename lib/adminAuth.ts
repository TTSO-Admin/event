// lib/adminAuth.ts
import crypto from 'crypto';

const MAX_AGE_SECONDS = 60 * 60 * 8; // 8 小時 / 8 hours

export function signAdminToken(moduleKey: string): string {
  const exp = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = `${moduleKey}.${exp}`;
  const sig = crypto
    .createHmac('sha256', process.env.ADMIN_SECRET as string)
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined, moduleKey: string): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [m, exp, sig] = parts;
  if (m !== moduleKey) return false;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;

  const expected = crypto
    .createHmac('sha256', process.env.ADMIN_SECRET as string)
    .update(`${m}.${exp}`)
    .digest('hex');

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const ADMIN_TOKEN_MAX_AGE = MAX_AGE_SECONDS;