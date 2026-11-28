/**
 * POST /api/auth/reset-password/request-otp — ขั้นที่ 1/3 ของ flow กู้บัญชี
 *
 * flow นี้มีไว้สาธิตเรื่องเดียวที่สำคัญที่สุด: **claim `step`**
 *   ขั้น 1 → ออก token step='otp-required'   (ทำได้อย่างเดียวคือส่ง OTP มาตรวจ)
 *   ขั้น 2 → ออก token step='password-reset' (ทำได้อย่างเดียวคือตั้งรหัสใหม่)
 *   ขั้น 3 → ล้าง session ทิ้ง ต้อง login ใหม่
 * token ของขั้น 1 เอาไปยิงขั้น 3 ไม่ได้ และเอาไปเรียก /api/me ก็ไม่ได้ (step-confusion, CWE-863)
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withCSRF } from '@/libs/withCSRF';
import { withZod } from '@/libs/withZod';
import { requestOtpSchema, type RequestOtpInput } from '@/libs/schemas';
import { findUser } from '@/data/users';
import { issueOtp } from '@/data/otpStore';
import { setSessionCookie } from '@/libs/session';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';

export const POST = apiHandler(
  withRateLimit({ limit: 3, window: '1 m' }), // ขอ OTP ถี่ ๆ = ทั้งกวนคนอื่นและเปลืองค่า SMS
  withCSRF(),
  withZod(requestOtpSchema),
  async (req, _ctx, shared) => {
    const { username } = shared.body as RequestOtpInput;
    const user = findUser(username);

    // ★ ตอบ "สำเร็จ" เหมือนกันหมดไม่ว่า username จะมีจริงหรือไม่
    //   ถ้าตอบว่า "ไม่พบผู้ใช้" = ยกรายชื่อ user ทั้งระบบให้ผู้โจมตีฟรี ๆ (user enumeration)
    if (!user) {
      logger.warn(
        { ...logCtx(req, { username }), failReason: 'user-not-found' },
        'reset-password: otp requested for unknown user',
      );
      return apiSuccess({ sent: true }); // ตอบเหมือนกรณีสำเร็จ
    }

    const otp = issueOtp(user.username);
    // ในระบบจริงตรงนี้คือส่ง SMS/อีเมล — ห้อง lab พิมพ์ลง console ให้เห็น
    // ⚠️ สังเกตว่า field ชื่อ `otp` จะถูก pino redact อัตโนมัติ ลองดูใน log ได้เลย
    logger.info(
      { ...logCtx(req, { username: user.username }), otp, channel: 'console-demo' },
      'reset-password: otp issued',
    );
    console.log(`\n  ┌── [DEMO ONLY] OTP ของ ${user.username} คือ ${otp} (อายุ 5 นาที)\n`);

    const res = apiSuccess({ sent: true });
    // token สิทธิ์ต่ำ อายุสั้น 5 นาที
    await setSessionCookie(res, {
      username: user.username,
      role: user.role,
      step: 'otp-required',
      src: 'reset-password',
    }, 300);
    return res;
  },
);
