/**
 * libs/withCSRF.ts — guard กัน CSRF ด้วยวิธี double-submit cookie  [Lab 6]
 * OWASP A01:2025 Broken Access Control · CWE-352 Cross-Site Request Forgery
 *
 * หลักการ: server ออก CSRF_TOKEN เป็น cookie ที่ JS อ่านได้ (httpOnly:false โดยเจตนา)
 * client ต้องอ่านค่านั้นแล้วแนบกลับมาใน header `x-csrf-token`
 * เว็บของผู้โจมตีสั่งเบราว์เซอร์ส่ง cookie ไปด้วยได้ แต่ **อ่านค่า cookie ของโดเมนเราไม่ได้**
 * จึงเดา header ไม่ถูก → request ถูกปฏิเสธ
 *
 * ตัวป้องกัน session จริงยังคงเป็น SESSION cookie ที่ httpOnly + sameSite=strict
 * CSRF_TOKEN เป็นแค่ชั้นเสริม — เปิดเผยได้ ไม่ใช่ความลับ
 */
import 'server-only';
import type { NextRequest } from 'next/server';
import { apiError } from './apiResponse';
import { logger } from './logger';
import { logCtx } from './logCtx';

const MUTATING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

/** เทียบสตริงแบบใช้เวลาคงที่ ลดโอกาสรั่วข้อมูลผ่าน timing */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function withCSRF() {
  return (req: NextRequest) => {
    if (!MUTATING_METHODS.includes(req.method)) return null;

    const cookie = req.cookies.get('CSRF_TOKEN')?.value;
    const header = req.headers.get('x-csrf-token');

    if (!cookie || !header || !safeEqual(cookie, header)) {
      logger.warn(
        { ...logCtx(req), hasCookie: !!cookie, hasHeader: !!header },
        'security: csrf token mismatch',
      );
      return apiError('Invalid CSRF Token', { code: 403, status: 403 });
    }
    return null;
  };
}
