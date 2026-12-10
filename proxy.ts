/**
 * proxy.ts — ด่านแรกที่ทุก request ต้องผ่าน  [Lab 2 → Lab 3 → Lab 4 → Lab 6]
 *
 * Next.js 16 เปลี่ยนชื่อไฟล์นี้จาก `middleware.ts` เป็น `proxy.ts`
 * (`export function proxy()` + `export const config`)
 *
 * ตอนนี้ทำ 3 หน้าที่:
 *   1) สร้าง CSP nonce ใหม่ทุก request          [Lab 3]
 *   2) ใส่ security headers ทุก response         [Lab 2]
 *   3) ตรวจบัตร session → พาไปหน้าที่ถูกต้อง    [Lab 4]
 *
 * ★ ข้อ 3 เป็น "ด่าน UX" (พาผู้ใช้ไปหน้าที่ถูก) ไม่ใช่ด่านสุดท้าย
 *   ผู้โจมตียิง /api/... ตรง ๆ ได้ — ด่านจริงต้องอยู่ที่ API (พรุ่งนี้)
 *
 * ⚠️ ไฟล์นี้ทำงานกับแทบทุก request — ทำให้เบาที่สุด: ไม่อ่านไฟล์ ไม่ต่อ DB ไม่เขียน log ที่นี่
 *    (Next 16 รัน proxy บน Node.js แล้ว import ได้ทุกอย่าง แต่ทุกมิลลิวินาทีที่เพิ่ม = ทุกหน้าช้าลง)
 */
import { NextResponse, type NextRequest } from 'next/server';
import { decryptSession } from '@/libs/token';

/** หน้าที่ต้อง login ก่อนถึงจะเข้าได้ */
const PROTECTED_PATHS = ['/home', '/admin'];
/** หน้าที่ login แล้วไม่ควรเข้าอีก (พากลับ /home) */
const AUTH_PATHS = ['/login'];

// ★ Lab 4: เปลี่ยนเป็น async เพราะ decryptSession ต้อง await
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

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

  // ---------------------------------------------------------------------------
  // 3) ตรวจบัตร session แล้วพาไปหน้าที่ถูกต้อง   [Lab 4]
  // ---------------------------------------------------------------------------
  const session = await decryptSession(req.cookies.get('SESSION')?.value); // ใช้ไม่ได้ = null
  const isLoggedIn = session !== null;

  const isProtected = PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthPage = AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  let res: NextResponse;
  if (isProtected && !isLoggedIn) {
    res = NextResponse.redirect(new URL('/login', req.url));   // ยังไม่ login → ไปหน้า login
  } else if (isAuthPage && isLoggedIn) {
    res = NextResponse.redirect(new URL('/home', req.url));    // login แล้ว → ไม่ต้องเห็นหน้า login อีก
  } else {
    res = NextResponse.next({ request: { headers: requestHeaders } }); // ปล่อยผ่านตามปกติ
  }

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
