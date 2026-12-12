/**
 * libs/apiClient.ts — ตัวห่อ fetch สำหรับฝั่งหน้าเว็บ  [Lab 6]
 *
 * ★ แนบ header `x-csrf-token` ให้อัตโนมัติทุก POST / PUT / PATCH / DELETE
 *   ทำไมต้องมี: ถ้าปล่อยให้แต่ละหน้าเรียก fetch เอง สักวันจะมีคนลืมแนบ token → ได้ 403
 *   แล้วคนมักแก้ผิดที่ด้วยการไป comment `withCSRF()` ทิ้งที่ route — ซึ่งคือการปิดด่านทั้งระบบ
 *
 * ใช้:  const result = await apiFetch<ข้อมูลที่ได้>('/api/...', { json: { ... } });
 *       if (result.ok) { result.data … } else { result.error.code · result.error.message }
 *
 * - ส่ง `json` มา = POST + ตั้ง Content-Type ให้เอง
 * - คืนค่าเป็นรูปเดียวกับ apiSuccess / apiError ของฝั่ง server เสมอ
 */
'use client';

/** อ่าน cookie ที่ JS อ่านได้ (CSRF_TOKEN ตั้ง httpOnly:false โดยเจตนา) */
function readCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match?.[2] ? decodeURIComponent(match[2]) : '';
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: number; message: string; detail?: unknown } };

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<ApiResult<T>> {
  const { json, ...rest } = init;
  const method = rest.method ?? (json !== undefined ? 'POST' : 'GET');

  const headers = new Headers(rest.headers);
  if (json !== undefined) headers.set('Content-Type', 'application/json');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('x-csrf-token', readCookie('CSRF_TOKEN'));   // ★ แนบให้เอง ไม่มีทางลืม
  }

  const res = await fetch(path, {
    ...rest,
    method,
    headers,
    credentials: 'same-origin',                               // ส่ง cookie เฉพาะเว็บเดียวกัน
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });

  try {
    return (await res.json()) as ApiResult<T>;
  } catch {
    // ตอบกลับมาไม่ใช่ JSON (เช่นหน้า error ของ proxy) → แปลงเป็นรูปเดียวกัน
    return { ok: false, error: { code: res.status, message: 'Unexpected response' } };
  }
}
