/**
 * libs/withAuth.ts — guard ตรวจ session และสิทธิ์  [Lab 6]
 * OWASP A01:2025 Broken Access Control · CWE-863 Incorrect Authorization
 *
 * ★ หลักการที่สำคัญที่สุดของไฟล์นี้: **default = ปลอดภัย**
 *   เรียก withAuth() เปล่า ๆ = รับเฉพาะ session ที่ login เต็มรูปแบบ
 *   → endpoint ใหม่ที่ทีมเขียนในอนาคตจะปลอดภัยเองโดยไม่ต้องจำอะไร
 *   → route ที่ตั้งใจรับ token สิทธิ์ต่ำ (flow กู้บัญชี) ต้องเขียน step เองให้เห็นชัด ๆ
 *
 * กัน step-confusion: token ที่ออกให้ "ขั้นกรอก OTP" เอาไปยิง endpoint "ตั้งรหัสใหม่" ไม่ได้
 */
import 'server-only';
import type { NextRequest } from 'next/server';
import { apiError } from './apiResponse';
import { verifySession } from './session';
import type { SessionStep } from './token';

export function withAuth(opts?: { step?: SessionStep | SessionStep[]; role?: 'admin' | 'user' }) {
  const allowedSteps: SessionStep[] = opts?.step ? [opts.step].flat() : ['authenticated'];

  return async (req: NextRequest) => {
    const user = await verifySession(req);

    if (!user) {
      // TODO (Lab 8): บันทึก log ตรงนี้
      return apiError('Unauthorized', { code: 401, status: 401 });
    }

    if (!allowedSteps.includes(user.step)) {
      // TODO (Lab 8): บันทึก log ตรงนี้
      return apiError('Forbidden', { code: 403, status: 403 });
    }

    // least privilege: ตรวจ role จาก claim ใน token ไม่ใช่จากค่าที่ client ส่งมา
    if (opts?.role && user.role !== opts.role) {
      // TODO (Lab 8): บันทึก log ตรงนี้
      return apiError('Forbidden', { code: 403, status: 403 });
    }

    return { user }; // merge เข้า sharedData → handler รับไปใช้ได้เลย
  };
}
