/**
 * libs/apiResponse.ts — รูปแบบ response มาตรฐานของทุก endpoint  [Lab 5]
 * OWASP A10:2025 Mishandling of Exceptional Conditions
 *
 * แยก 2 อย่างออกจากกันให้ชัด:
 *   business error  = ระบบทำงานปกติ แต่ผลลัพธ์ไม่สำเร็จ (รหัสผ่านผิด, OTP ไม่ตรง)
 *                     → HTTP 200 + ok:false   (client แสดงข้อความให้ผู้ใช้)
 *   transport error = request ใช้ไม่ได้ตั้งแต่แรก (ไม่ได้ login, CSRF ผิด, ยิงถี่)
 *                     → HTTP 401/403/422/429/500
 *
 * ⚠️ กับดักที่ต้องรู้: business error เป็น HTTP 200 → ตัวจับ error กลางมองไม่เห็น
 *    ดังนั้น **handler ต้อง logger.error เองทุก failure path** ไม่งั้นเงียบสนิท
 */
import { NextResponse } from 'next/server';

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = { ok: false; error: { code: number; message: string; detail?: unknown } };

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ ok: true as const, data }, { status });
}

export function apiError(
  message: string,
  opts: { code: number; status?: number; detail?: unknown } = { code: 400 },
): NextResponse<ApiFailure> {
  const { code, status, detail } = opts;
  return NextResponse.json(
    { ok: false as const, error: { code, message, ...(detail !== undefined ? { detail } : {}) } },
    // ไม่ระบุ status = business error → HTTP 200
    { status: status ?? 200 },
  );
}
