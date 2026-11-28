/**
 * proxy.ts — ด่านแรกที่ทุก request ต้องผ่าน  [Lab 2 → Lab 3 → Lab 4 → Lab 6]
 *
 * Next.js 16 เปลี่ยนชื่อไฟล์นี้จาก `middleware.ts` เป็น `proxy.ts`
 * (`export function proxy()` + `export const config`)
 *
 * ตอนนี้ทำ 2 หน้าที่:
 *   1) สร้าง CSP nonce ใหม่ทุก request   [Lab 3]
 *   2) ใส่ security headers ทุก response  [Lab 2]
 * Lab 4 จะเพิ่มการเด้งไปหน้า login เข้ามาในไฟล์นี้
 *
 * ⚠️ ไฟล์นี้ทำงานกับแทบทุก request — ทำให้เบาที่สุด: ไม่อ่านไฟล์ ไม่ต่อ DB ไม่เขียน log ที่นี่
 *    (Next 16 รัน proxy บน Node.js แล้ว import ได้ทุกอย่าง แต่ทุกมิลลิวินาทีที่เพิ่ม = ทุกหน้าช้าลง)
 */
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  // ---------------------------------------------------------------------------
  // 1) CSP nonce — สุ่มใหม่ทุก request   [Lab 3]
  // ---------------------------------------------------------------------------
  const nonce = crypto.randomUUID();
  const isDev = process.env.NODE_ENV !== 'production';

  const scriptSrc = isDev
    // dev: Turbopack/HMR ต้องใช้ eval + inline → ยอมผ่อนเฉพาะตอน dev
    ? `'self' 'unsafe-inline' 'unsafe-eval'`
    // prod: อนุญาตเฉพาะ script ที่มี nonce ตรงกัน
    // 'strict-dynamic' = script ที่ผ่าน nonce แล้ว โหลด script ลูกต่อได้เอง
    //                    (จำเป็นเพราะ Next โหลด chunk ต่อกันเป็นทอด ๆ)
    : `'self' 'nonce-${nonce}' 'strict-dynamic'`;

  const csp = [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    // style-src ยังคง 'unsafe-inline' — Next/UI library ฉีด inline style
    // เป็นการแลกที่ยอมรับได้ (XSS ผ่าน style อันตรายน้อยกว่ามาก) แต่ต้องรู้ว่าแลกอะไรอยู่
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `object-src 'none'`,       // กัน <object>/<embed> โหลด Flash/PDF plugin เก่า ๆ
    `frame-ancestors 'none'`,  // กัน clickjacking (คู่กับ X-Frame-Options)
    `base-uri 'self'`,         // กัน <base href="//evil"> เปลี่ยนปลายทาง relative URL ทั้งหน้า
    `form-action 'self'`,      // กันฟอร์มถูกดัดแปลงให้ submit ออกนอกไซต์
  ].join('; ');

  // ★ ต้องส่ง CSP เข้าไปทาง **request headers** ด้วย
  // Next จะอ่าน nonce จาก header ตัวนี้ แล้วแปะใส่ <script> ที่มันสร้างเองอัตโนมัติ
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });

  // ---------------------------------------------------------------------------
  // 2) Security headers — ใส่ทุก response   [Lab 2]
  // ---------------------------------------------------------------------------
  res.headers.set('Content-Security-Policy', csp);            // ตัวที่เบราว์เซอร์บังคับใช้จริง
  res.headers.set('X-Frame-Options', 'DENY');                 // clickjacking (CWE-1021)
  res.headers.set('X-Content-Type-Options', 'nosniff');       // กันเบราว์เซอร์เดา MIME type เอง
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // HSTS ใส่เฉพาะ production — ใส่ตอน dev แล้วเบราว์เซอร์จะจำ localhost เป็น https ยาว 2 ปี
  if (process.env.NODE_ENV === 'production') {
    res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }

  return res;
}

/**
 * matcher — บอกว่า proxy นี้ทำงานกับ path ไหนบ้าง
 * ยกเว้น 4 อย่าง: ไฟล์ JS/CSS ของ Next · รูปที่ Next ย่อขนาด · favicon · .well-known
 * ⚠️ อะไรที่หลุดจาก matcher = ไม่มี security header ติดไปด้วย
 */
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.well-known).*)'],
};
