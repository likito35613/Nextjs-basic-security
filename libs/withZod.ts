/**
 * libs/withZod.ts — guard ตรวจรูปแบบข้อมูลที่ client ส่งเข้ามา  [Lab 5]
 * OWASP A05:2025 Injection
 *
 * "Never trust the client" — ทุกค่าที่มาจาก body ต้องผ่าน schema ก่อนเสมอ
 *
 * ทำงาน 3 ขั้น
 *   ① อ่าน JSON จาก body          อ่านไม่ได้        → 422 Invalid JSON body
 *   ② ตรวจกับ schema (safeParse)   ไม่ผ่าน          → 422 Validation failed + รายการ field ที่ผิด
 *   ③ ผ่าน                          ฝาก { body } ให้ handler ใช้ — body มี type จริง ไม่ใช่ any
 */
import 'server-only';
import type { NextRequest } from 'next/server';
import type { ZodType, ZodError } from 'zod';
import { apiError } from './apiResponse';

/** แปลง error ของ zod เป็น [{ field, message }] — บอกแค่ชื่อ field + เหตุผล ไม่ส่งค่าที่ผู้ใช้กรอกกลับไป */
function formatIssues(error: ZodError) {
  return error.issues.map((i) => ({ field: i.path.join('.') || '(root)', message: i.message }));
}

export function withZod<T>(schema: ZodType<T>) {
  return async (req: NextRequest) => {
    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      return apiError('Invalid JSON body', { code: 422, status: 422 });
    }

    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      // 422 = transport error (request ผิดรูปตั้งแต่แรก) ไม่ใช่ business error
      // detail บอกแค่ชื่อ field + ข้อความ ไม่สะท้อนค่าที่ผู้ใช้ส่งมากลับไป (กัน reflected XSS / echo PII)
      return apiError('Validation failed', { code: 422, status: 422, detail: formatIssues(parsed.error) });
    }

    return { body: parsed.data };
  };
}
