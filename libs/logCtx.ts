/**
 * libs/logCtx.ts — บริบทมาตรฐานที่ทุก log ต้องมี  [Lab 8]
 * OWASP A09:2025 Security Logging and Alerting Failures
 * บริบทมาตรฐานที่ทุก log ของ request ต้องมี: ใครยิงมา จากที่ไหน ด้วยอะไร
 */
import type { NextRequest } from 'next/server';
import { LOCALE_COOKIE, resolveLocale } from './locale';

/** ดึง client IP — หลัง reverse proxy (IIS/nginx) ต้องอ่านจาก x-forwarded-for */
export function clientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  // x-forwarded-for อาจเป็น "client, proxy1, proxy2" → เอาตัวแรก
  if (xff) return xff.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip') || 'unknown';
}

export function logCtx(req: NextRequest, extra: Record<string, unknown> = {}) {
  return {
    ip: clientIp(req),
    ua: req.headers.get('user-agent')?.slice(0, 200) ?? 'unknown',
    method: req.method,
    path: new URL(req.url).pathname, // ⚠️ path เท่านั้น ไม่เอา query string (อาจมี PII ติดมา)
    // ★ ภาษาที่ผู้ใช้เลือก — ผ่าน allowlist แล้วเท่านั้น  [Lab 10]
    //   ถ้าเก็บค่าดิบจาก cookie ตรง ๆ = ผู้ใช้ยัดข้อความอะไรลง log ของเราก็ได้ (log injection)
    locale: resolveLocale(req.cookies.get(LOCALE_COOKIE)?.value),
    ...extra,
  };
}
