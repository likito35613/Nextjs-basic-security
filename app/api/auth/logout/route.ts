/** POST /api/auth/logout */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withCSRF } from '@/libs/withCSRF';
import { withAuth } from '@/libs/withAuth';
import { clearSessionCookie } from '@/libs/session';
import type { VerifiedSession } from '@/libs/token';

export const POST = apiHandler(
  withCSRF(),
  // รับได้ทุก step — ผู้ใช้ต้องออกจากระบบได้เสมอไม่ว่าค้างอยู่ขั้นไหน
  withAuth({ step: ['authenticated', 'otp-required', 'password-reset'] }),
  async (req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;
    const res = apiSuccess({ loggedOut: true });
    clearSessionCookie(res);
    // TODO (Lab 8): เปลี่ยนเป็น structured logging
    console.info(`logout: ${user.username}`);
    return res;
  },
);
