/** POST /api/auth/reset-password/set-password — ขั้นที่ 3/3 */
import { apiHandler } from '@/libs/apiHandler';
import { apiError, apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withCSRF } from '@/libs/withCSRF';
import { withAuth } from '@/libs/withAuth';
import { withZod } from '@/libs/withZod';
import { setPasswordSchema, type SetPasswordInput } from '@/libs/schemas';
import { updatePassword } from '@/data/users';
import { clearSessionCookie } from '@/libs/session';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';
import type { VerifiedSession } from '@/libs/token';

export const POST = apiHandler(
  withRateLimit({ limit: 5, window: '1 m' }),
  withCSRF(),
  withAuth({ step: 'password-reset' }), // เฉพาะ token ที่ผ่าน OTP มาแล้วเท่านั้น
  withZod(setPasswordSchema),
  async (req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;
    const { password } = shared.body as SetPasswordInput;

    // username มาจาก token ไม่ใช่จาก body — ไม่งั้นผู้โจมตีตั้งรหัสผ่านให้คนอื่นได้
    const ok = await updatePassword(user.username, password);
    if (!ok) {
      logger.error(
        { ...logCtx(req, { username: user.username }), failReason: 'user-not-found' },
        'reset-password: failed',
      );
      return apiError('ไม่สามารถตั้งรหัสผ่านใหม่ได้', { code: 4003 });
    }

    const res = apiSuccess({ updated: true });
    clearSessionCookie(res); // ตั้งรหัสใหม่แล้วต้อง login ใหม่เสมอ
    logger.info({ ...logCtx(req, { username: user.username }) }, 'reset-password: success');
    return res;
  },
);
