/**
 * libs/apiHandler.ts — หัวใจของฝั่ง API: ร้อย "guard" เข้าเป็นลูกโซ่  [Lab 5]
 * OWASP A06:2025 Insecure Design
 *
 * หัวใจของฝั่ง API: ร้อย middleware เป็นลูกโซ่ แต่ละตัวคืนค่าได้ 3 แบบ
 *   NextResponse → หยุดทันที ส่ง response นั้นกลับ (เช่น 401, 403, 429)
 *   null         → ผ่าน ไปตัวถัดไป
 *   object       → ผ่าน + merge ค่าลง sharedData ให้ตัวถัดไปและ handler ใช้ต่อ
 *
 * ทำไมต้องทำแบบนี้: ทุก route หน้าตาเหมือนกันหมด → อ่านปุ๊บรู้ทันทีว่า endpoint นี้ป้องกันอะไรไว้บ้าง
 * และ "ลืมใส่" กลายเป็นเรื่องที่เห็นได้ด้วยตาใน code review
 */
import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { apiError } from './apiResponse';
import { logger } from './logger';
import { logCtx } from './logCtx';

export type RouteContext = { params: Promise<Record<string, string | string[] | undefined>> };

/** ถุงข้อมูลที่ middleware ส่งต่อกันไปเรื่อย ๆ จนถึง handler */
export type SharedData = Record<string, unknown>;

export type ApiMiddleware = (
  req: NextRequest,
  ctx: RouteContext,
  shared: SharedData,
) => Promise<NextResponse | SharedData | null> | NextResponse | SharedData | null;

export function apiHandler(...chain: ApiMiddleware[]) {
  return async (req: NextRequest, ctx: RouteContext): Promise<NextResponse> => {
    const shared: SharedData = {};
    try {
      for (const step of chain) {
        const result = await step(req, ctx, shared);
        if (result instanceof NextResponse) return result; // หยุด
        if (result && typeof result === 'object') Object.assign(shared, result); // merge
        // null → ไปต่อ
      }
      // ไม่ควรมาถึงบรรทัดนี้ (ตัวสุดท้ายของ chain คือ handler ที่ต้องคืน NextResponse)
      return apiError('Handler did not return a response', { code: 500, status: 500 });
    } catch (err) {
      /**
       * ตัวจับ error กลาง — จับได้เฉพาะ exception ที่โยนออกมาเท่านั้น
       * ⚠️ business error ที่คืน apiError(...) แบบ HTTP 200 จะ **ไม่** มาถึงตรงนี้
       *    → handler ต้อง logger.error เองในทุก failure path (ดู libs/apiResponse.ts)
       */
      logger.error(
        {
          ...logCtx(req),
          failReason: err instanceof Error ? err.message : 'unknown',
          stack: err instanceof Error ? err.stack : undefined,
        },
        'api: unhandled error',
      );
      // ห้ามส่ง stack/ข้อความ error จริงกลับไปหา client (CWE-209 information exposure)
      return apiError('Internal Server Error', { code: 500, status: 500 });
    }
  };
}
