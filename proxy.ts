/**
 * proxy.ts — ด่านแรกที่ทุก request ต้องผ่าน  [Lab 2 → Lab 4 → Lab 6]
 *
 * Next.js 16 เปลี่ยนชื่อไฟล์นี้จาก `middleware.ts` เป็น `proxy.ts`
 * (`export function proxy()` + `export const config`)
 *
 * ตอนนี้ทำหน้าที่เดียว: ใส่ security headers ทุก response
 * เดี๋ยว Lab 3-4 จะเพิ่ม CSP nonce และ route protection เข้ามาในไฟล์นี้
 */
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  const res = NextResponse.next({ request: { headers: new Headers(req.headers) } });

  // security headers — ใส่ทุก response  [Lab 2]
  res.headers.set('X-Frame-Options', 'DENY');                 // clickjacking (CWE-1021)
  res.headers.set('X-Content-Type-Options', 'nosniff');       // กันเบราว์เซอร์เดา MIME type เอง
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // HSTS ใส่เฉพาะ production — ใส่ตอน dev แล้วเบราว์เซอร์จะจำ localhost เป็น https ยาว 2 ปี
  if (process.env.NODE_ENV === 'production') {
    res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }

  // TODO (Lab 3): เพิ่ม Content-Security-Policy แบบ nonce ตรงนี้
  return res;
}

/** matcher — บอกว่า proxy นี้ทำงานกับ path ไหนบ้าง (ยกเว้น static asset) */
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.well-known).*)'],
};
