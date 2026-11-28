/**
 * POST /api/auth/login — โครง handler มาตรฐานของโปรเจคนี้  [Lab 5 + Lab 6]
 *
 * ★ ลำดับใน chain สำคัญมาก: rate-limit → CSRF → auth → validate → handler
 *   เหตุผล: ตรวจอันที่ "ถูกที่สุด" ก่อน — ไม่มีเหตุผลจะไปเสียเวลา parse JSON
 *   หรือคำนวณ bcrypt ให้ request ที่ยิงถี่เกินหรือ CSRF ไม่ผ่านอยู่แล้ว
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiError, apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withCSRF } from '@/libs/withCSRF';
import { withZod } from '@/libs/withZod';
import { loginSchema, type LoginInput } from '@/libs/schemas';
import { verifyPassword } from '@/data/users';
import { setSessionCookie } from '@/libs/session';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';
import { safeInternalPath } from '@/libs/safeRedirect';

export const POST = apiHandler(
  withRateLimit({ limit: 5, window: '1 m' }), // login ยิงได้ 5 ครั้ง/นาที/IP
  withCSRF(),
  // ไม่มี withAuth — endpoint นี้คือ "ประตูแรก" ยังไม่มี session
  withZod(loginSchema),
  async (req, _ctx, shared) => {
    const { username, password } = shared.body as LoginInput;
    const returnTo = new URL(req.url).searchParams.get('return_url') ?? '/home';

    const user = await verifyPassword(username, password);

    if (!user) {
      // ── failure path ต้อง log เอง! ──────────────────────────────────────────
      // นี่คือ business error → HTTP 200 → ตัวจับ error กลางใน apiHandler มองไม่เห็น
      // ถ้าไม่ log ตรงนี้ = คนพยายามเดารหัสผ่าน 1000 ครั้งแล้วไม่มีร่องรอยเลย
      logger.error(
        { ...logCtx(req, { username, password }), failReason: 'invalid-credentials' },
        'login: failed',
      );
      // ข้อความเดียวกันทั้งกรณี "ไม่มี user" และ "รหัสผ่านผิด"
      // → ผู้โจมตีแยกไม่ออกว่า username ไหนมีจริง (กัน user enumeration)
      return apiError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', { code: 4001 });
    }

    const res = apiSuccess({ username: user.username, role: user.role, returnTo });
    // ผูก role/src ไว้ที่ claim ของ token ตั้งแต่ประตูแรก
    // ขั้นต่อ ๆ ไปอ่านจาก token — ไม่รับค่าพวกนี้จาก client อีก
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
