/** GET /api/me — ตัวอย่าง endpoint ที่ป้องกันด้วย withAuth() เปล่า ๆ (default = ต้อง login เต็ม) */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withAuth } from '@/libs/withAuth';
import type { VerifiedSession } from '@/libs/token';

export const GET = apiHandler(
  withRateLimit({ limit: 60, window: '1 m' }),
  // ไม่ต้องมี withCSRF เพราะเป็น GET (ไม่เปลี่ยนสถานะอะไร)
  withAuth(),
  async (_req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;
    return apiSuccess({
      username: user.username,
      role: user.role,
      step: user.step,
      src: user.src,
      expiresAt: new Date(user.exp * 1000).toISOString(),
    });
  },
);
