/**
 * GET /api/me — ข้อมูลของผู้ใช้ที่ login อยู่  [Lab 6]
 * ต้อง login ก่อนถึงจะเรียกได้ — ไม่ได้ login = 401
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withAuth } from '@/libs/withAuth';
import type { VerifiedSession } from '@/libs/token';

export const GET = apiHandler(
  withAuth(),                                   // ด่านตรวจ: ต้อง login แล้ว
  async (_req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;  // withAuth ฝากมาให้
    return apiSuccess({ username: user.username, role: user.role });
  },
);
