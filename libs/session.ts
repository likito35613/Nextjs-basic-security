/**
 * libs/session.ts — ออกและอ่าน session cookie  [Lab 4]
 * OWASP A04:2025 Cryptographic Failures
 * ฝั่ง server เท่านั้น: อ่าน/ออก session cookie
 */
import 'server-only';
import type { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  decryptSession,
  encodeCookieToken,
  encryptSession,
  type SessionClaims,
  type VerifiedSession,
} from './token';

export const SESSION_COOKIE = 'SESSION';
export const CSRF_COOKIE = 'CSRF_TOKEN';

function ttl(): number {
  return Number(process.env.SESSION_TTL) || 1800;
}

/** อ่าน session จาก request (ใช้ใน API route) */
export async function verifySession(req: NextRequest): Promise<VerifiedSession | null> {
  return decryptSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/** อ่าน session จาก Server Component / page (ไม่มี req ให้ใช้) */
export async function getSession(): Promise<VerifiedSession | null> {
  const store = await cookies();
  return decryptSession(store.get(SESSION_COOKIE)?.value);
}

/**
 * ออก session cookie ให้ response
 * cookie flags ทั้ง 3 ตัวคือหัวใจของเรื่องนี้
 */
export async function setSessionCookie(
  res: NextResponse,
  claims: SessionClaims,
  ttlSeconds = ttl(),
): Promise<void> {
  const jwe = await encryptSession(claims, ttlSeconds);
  res.cookies.set(SESSION_COOKIE, encodeCookieToken(jwe), {
    httpOnly: true,   // JS อ่านไม่ได้ → XSS ขโมย session ไม่ได้ (CWE-1004)
    secure: process.env.NODE_ENV === 'production', // prod ส่งเฉพาะ HTTPS (CWE-614)
    sameSite: 'strict', // ไม่ส่งข้ามไซต์ → กัน CSRF อีกชั้น (CWE-1275)
    path: '/',
    maxAge: ttlSeconds,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  res.cookies.set(CSRF_COOKIE, '', { httpOnly: false, path: '/', maxAge: 0 });
}
