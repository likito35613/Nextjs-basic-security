/**
 * libs/apiClient.ts — ตัวห่อ fetch ที่ใช้ฝั่ง client  [Lab 10]
 * ตัวห่อ fetch ที่ **แนบ x-csrf-token ให้อัตโนมัติ** ทุก mutating request
 *
 * ทำไมต้องมีไฟล์นี้: ถ้าปล่อยให้แต่ละหน้าเรียก fetch เอง สักวันจะมีคนลืมแนบ token
 * แล้วแทนที่จะไปแก้ที่หน้านั้น คนมักจะไป comment `withCSRF()` ทิ้งที่ route แทน — ซึ่งคือหายนะ
 */
'use client';

/** อ่าน cookie ที่ไม่ใช่ httpOnly (CSRF_TOKEN ถูกตั้งเป็น httpOnly:false โดยเจตนา) */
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
  const method = rest.method ?? (json ? 'POST' : 'GET');

  const headers = new Headers(rest.headers);
  if (json !== undefined) headers.set('Content-Type', 'application/json');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('x-csrf-token', readCookie('CSRF_TOKEN'));
  }

  const res = await fetch(path, {
    ...rest,
    method,
    headers,
    credentials: 'same-origin', // ส่ง cookie ไปด้วย แต่เฉพาะ origin เดียวกัน
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });

  try {
    return (await res.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: { code: res.status, message: `HTTP ${res.status}` } };
  }
}
