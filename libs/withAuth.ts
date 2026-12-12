/**
 * libs/withAuth.ts — guard ตรวจว่า login แล้วหรือยัง (และมีสิทธิ์พอไหม)  [Lab 6]
 * OWASP A01:2025 Broken Access Control · CWE-862 Missing Authorization
 *
 * ใช้:  withAuth()                  → ต้อง login แล้ว             ไม่ผ่าน = 401 Unauthorized
 *       withAuth({ role: 'admin' }) → ต้อง login และเป็น admin   role ไม่ตรง = 403 Forbidden
 *
 * ★ ผ่านแล้วฝาก { user } (ข้อมูลในบัตร) ให้ handler ใช้ — handler ไม่ต้องถอดบัตรเอง
 * ★ role อ่านจากบัตรที่เข้ารหัส (JWE) — ไม่เคยรับจาก client จึงปลอมไม่ได้
 */
import 'server-only';
import type { NextRequest } from 'next/server';
import { apiError } from './apiResponse';
import { logger } from './logger';
import { logCtx } from './logCtx';
import { verifySession } from './session';

export function withAuth(opts?: { role?: 'admin' | 'user' }) {
  return async (req: NextRequest) => {
    const user = await verifySession(req);            // ถอดบัตรจาก cookie SESSION (ใช้ไม่ได้ = null)

    if (!user || user.step !== 'authenticated') {
      logger.warn({ ...logCtx(req) }, 'security: unauthorized - no valid session');
      return apiError('Unauthorized', { code: 401, status: 401 });   // ไม่มีบัตร / บัตรใช้ไม่ได้
    }

    if (opts?.role && user.role !== opts.role) {
      logger.warn({ ...logCtx(req, { username: user.username }), role: user.role, requiredRole: opts.role }, 'security: forbidden - insufficient role');
      return apiError('Forbidden', { code: 403, status: 403 });      // login แล้ว แต่สิทธิ์ไม่พอ
    }

    return { user };                                   // ผ่าน + ฝากข้อมูลผู้ใช้ให้ handler
  };
}
