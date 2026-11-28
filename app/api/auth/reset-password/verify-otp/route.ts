/** POST /api/auth/reset-password/verify-otp — ขั้นที่ 2/3 */
import { apiHandler } from '@/libs/apiHandler';
import { apiError, apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withCSRF } from '@/libs/withCSRF';
import { withAuth } from '@/libs/withAuth';
import { withZod } from '@/libs/withZod';
import { verifyOtpSchema, type VerifyOtpInput } from '@/libs/schemas';
import { verifyOtp } from '@/data/otpStore';
import { setSessionCookie } from '@/libs/session';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';
import type { VerifiedSession } from '@/libs/token';

export const POST = apiHandler(
  withRateLimit({ limit: 10, window: '1 m' }),
  withCSRF(),
  // ★ ต้องระบุ step เอง — ค่า default ของ withAuth คือ 'authenticated' ซึ่งจะปฏิเสธ token ใบนี้
  withAuth({ step: ['authenticated', 'otp-required', 'password-reset'] }),
  withZod(verifyOtpSchema),
  async (req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;
    const { otp } = shared.body as VerifyOtpInput;

    const result = verifyOtp(user.username, otp);
    if (result !== 'ok') {
      logger.error(
        { ...logCtx(req, { username: user.username }), failReason: result },
        'reset-password: otp verification failed',
      );
      return apiError('รหัส OTP ไม่ถูกต้องหรือหมดอายุ', { code: 4002 });
    }

    const res = apiSuccess({ verified: true });
    // เลื่อนขั้น: ออก token ใบใหม่ที่ทำได้อย่างเดียวคือ "ตั้งรหัสผ่านใหม่"
    await setSessionCookie(res, {
      username: user.username,
      role: user.role,
      step: 'password-reset',
      src: user.src, // src มาจาก token ใบเดิม ไม่รับจาก client ซ้ำ
    }, 300);

    logger.info({ ...logCtx(req, { username: user.username }) }, 'reset-password: otp verified');
    return res;
  },
);
