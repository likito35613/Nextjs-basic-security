/**
 * GET /api/admin/users — ตัวอย่าง least privilege
 * role ถูกอ่านจาก **claim ใน token** ไม่ใช่จาก header/query ที่ client ส่งมาได้เอง
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withAuth } from '@/libs/withAuth';
import { listUsers } from '@/data/users';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';
import type { VerifiedSession } from '@/libs/token';

export const GET = apiHandler(
  withRateLimit({ limit: 30, window: '1 m' }),
  withAuth({ role: 'admin' }),
  async (req, _ctx, shared) => {
    const user = shared.user as VerifiedSession;
    const rows = listUsers();
    // การเข้าถึงข้อมูลที่อ่อนไหวควรมีร่องรอยเสมอ (A09 — audit trail)
    logger.info({ ...logCtx(req, { username: user.username, count: rows.length }) }, 'admin: list users');
    return apiSuccess({ users: rows });
  },
);
