/** POST /api/auth/logout */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withCSRF } from '@/libs/withCSRF';
import { withAuth } from '@/libs/withAuth';
import { clearSessionCookie } from '@/libs/session';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';
import type { VerifiedSession } from '@/libs/token';

export const POST = apiHandler(
  withCSRF(),
  // รับได้ทุก step — ผู้ใช้ต้องออกจากระบบได้เสมอไม่ว่าค้างอยู่ขั้นไหน
  withAuth({ step: ['authenticated', 'otp-required', 'password-reset'] }),
  async (req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;
    const res = apiSuccess({ loggedOut: true });
    clearSessionCookie(res);
    logger.info({ ...logCtx(req, { username: user.username }) }, 'logout: success');
    return res;
  },
);
