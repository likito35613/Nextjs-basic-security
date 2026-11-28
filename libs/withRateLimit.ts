/**
 * libs/withRateLimit.ts — guard จำกัดจำนวนครั้งที่ยิงได้ต่อนาที  [Lab 6]
 * OWASP A07:2025 Authentication Failures · CWE-307 Improper Restriction of
 * Excessive Authentication Attempts (การเดารหัสผ่านรัว ๆ หรือ brute force)
 *
 * ⚠️ ข้อจำกัดที่ต้องรู้: เก็บสถานะไว้ใน Map ของ process นี้เท่านั้น
 *    - รันหลาย instance (PM2 cluster / k8s หลาย pod) → ผู้โจมตีได้โควตา × จำนวน instance
 *    - restart แล้วนับใหม่หมด
 *    ของจริงบน production ต้องใช้ store กลาง (Redis / Upstash) — แต่ "ตรรกะ" เหมือนกับข้างล่างนี้
 */
import 'server-only';
import type { NextRequest } from 'next/server';
import { apiError } from './apiResponse';
import { logger } from './logger';
import { clientIp, logCtx } from './logCtx';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/** '1 m' → 60000 ms ·  '30 s' → 30000 ·  '1 h' → 3600000 */
function parseWindow(window: string): number {
  const match = /^(\d+)\s*([smh])$/.exec(window.trim());
  if (!match) throw new Error(`Invalid window: ${window}`);
  const value = Number(match[1]);
  const unit = match[2];
  const factor = unit === 's' ? 1_000 : unit === 'm' ? 60_000 : 3_600_000;
  return value * factor;
}

export function withRateLimit(opts: { limit: number; window: string }) {
  const windowMs = parseWindow(opts.window);

  return (req: NextRequest) => {
    const now = Date.now();
    // key = IP + path → คนละ endpoint นับแยกกัน
    const key = `${clientIp(req)}:${new URL(req.url).pathname}`;

    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return null;
    }

    bucket.count += 1;
    if (bucket.count > opts.limit) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      logger.warn(
        { ...logCtx(req), limit: opts.limit, window: opts.window, retryAfter },
        'security: rate limit exceeded',
      );
      const res = apiError('Too Many Requests', { code: 429, status: 429 });
      res.headers.set('Retry-After', String(retryAfter));
      return res;
    }
    return null;
  };
}

/** เผื่อใช้ในเทส — ล้างสถานะทั้งหมด */
export function __resetRateLimit() {
  buckets.clear();
}
