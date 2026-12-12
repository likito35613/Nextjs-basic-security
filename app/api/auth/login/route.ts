/**
 * POST /api/auth/login — หลัง Lab 5: ใช้โครง apiHandler
 *
 * ★ ทุก endpoint จะหน้าตาแบบนี้: apiHandler( guard…, handler )
 *   ลำดับ: withRateLimit → withCSRF → withZod → handler (ถูกที่สุดก่อน แพงที่สุดท้ายสุด)
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiError, apiSuccess } from '@/libs/apiResponse';
import { withZod } from '@/libs/withZod';
import { withRateLimit } from '@/libs/withRateLimit';
import { withCSRF } from '@/libs/withCSRF';
import { loginSchema, type LoginInput } from '@/libs/schemas';
import { verifyPassword } from '@/data/users';
import { setSessionCookie } from '@/libs/session';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';

export const POST = apiHandler(
  withRateLimit({ limit: 5, window: '1 m' }), // login ได้ 5 ครั้ง/นาที/IP
  withCSRF(),                                 // ต้องแนบ x-csrf-token ให้ตรงกับ cookie
  withZod(loginSchema),                       // ข้อมูลผิดรูป → 422 ไม่ถึง handler เลย
  async (req, _ctx, shared) => {
    const { username, password } = shared.body as LoginInput;   // ผ่าน withZod แล้ว — ปลอดภัยและมี type

    const user = await verifyPassword(username, password);
    if (!user) {
      logger.error({ ...logCtx(req, { username }), failReason: 'invalid-credentials' }, 'login: failed');
      // business error → HTTP 200 + ok:false · ข้อความเดียวกันทั้ง "ไม่มีผู้ใช้" และ "รหัสผ่านผิด"
      return apiError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', { code: 4001 });
    }

    const res = apiSuccess({ username: user.username, role: user.role });
    await setSessionCookie(res, {
      username: user.username,
      role: user.role,
      step: 'authenticated',
      src: 'password-login',
    });
    logger.info({ ...logCtx(req, { username: user.username, role: user.role }) }, 'login: success');
    return res;
  },
);
