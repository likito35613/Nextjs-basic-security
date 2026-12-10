/**
 * libs/session.ts — ออก / อ่าน / ลบ cookie SESSION  [Lab 4]
 * OWASP A04:2025 Cryptographic Failures
 *
 * ไฟล์นี้มี 3 ฟังก์ชัน
 *   setSessionCookie()   ออกบัตรใส่ cookie พร้อม flag ครบ 3 ตัว   ← login route
 *   getSession()         อ่านบัตรจาก cookie ในหน้าเว็บฝั่ง server  ← app/home/page.tsx
 *   clearSessionCookie() ลบ cookie                                 ← logout route
 *
 * ★ งานเข้ารหัสจริงอยู่ใน libs/token.ts — ไฟล์นี้ดูแลเฉพาะเรื่อง cookie
 */
import 'server-only';                         // ใช้ได้เฉพาะฝั่ง server
import type { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  decryptSession,
  encodeCookieToken,
  encryptSession,
  type SessionClaims,
  type VerifiedSession,
} from './token';

export const SESSION_COOKIE = 'SESSION';

/** อายุบัตร (วินาที) — อ่านจาก SESSION_TTL ใน .env.local · ไม่ตั้ง = 1800 (30 นาที) */
function ttl(): number {
  return Number(process.env.SESSION_TTL) || 1800;
}

/** ออกบัตร: เข้ารหัส → แปลงเป็นเลขฐาน 16 → ใส่ cookie */
export async function setSessionCookie(
  res: NextResponse,
  claims: SessionClaims,
  ttlSeconds = ttl(),
): Promise<void> {
  const jwe = await encryptSession(claims, ttlSeconds);
  res.cookies.set(SESSION_COOKIE, encodeCookieToken(jwe), {
    httpOnly: true,                                 // JavaScript อ่านไม่ได้ → XSS ขโมยบัตรไม่ได้
    secure: process.env.NODE_ENV === 'production',  // production ส่งเฉพาะ HTTPS
    sameSite: 'strict',                             // ไม่แนบไปกับ request จากเว็บอื่น
    path: '/',                                      // ใช้ได้ทุกหน้า
    maxAge: ttlSeconds,                             // อายุ cookie = อายุบัตร
  });
}

/** อ่านบัตรในหน้าเว็บฝั่ง server (Server Component) — คืน null ถ้าไม่มี / ใช้ไม่ได้ */
export async function getSession(): Promise<VerifiedSession | null> {
  const store = await cookies();
  return decryptSession(store.get(SESSION_COOKIE)?.value);
}

/** ลบบัตร: ตั้งค่าว่าง + อายุ 0 วินาที */
export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
}
