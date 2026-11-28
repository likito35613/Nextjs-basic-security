/**
 * libs/withZod.ts — guard ตรวจรูปแบบข้อมูลที่ client ส่งเข้ามา  [Lab 5]
 * OWASP A05:2025 Injection
 *
 * "Never trust the client" — ทุกค่าที่มาจาก body/query ต้องผ่าน schema ก่อนเสมอ
 * ของแถมที่สำคัญ: หลังผ่าน zod แล้ว body มี **type จริง** ไม่ใช่ any
 * → TypeScript ช่วยจับที่เหลือให้ตั้งแต่ตอน compile
 */
import 'server-only';
import type { NextRequest } from 'next/server';
import type { ZodType, ZodError } from 'zod';
import { apiError } from './apiResponse';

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

/** ใช้กับ query string (GET) */
export function withZodQuery<T>(schema: ZodType<T>) {
  return (req: NextRequest) => {
    const params = Object.fromEntries(new URL(req.url).searchParams.entries());
    const parsed = schema.safeParse(params);
    if (!parsed.success) {
      return apiError('Validation failed', { code: 422, status: 422, detail: formatIssues(parsed.error) });
    }
    return { query: parsed.data };
  };
}
