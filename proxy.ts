/**
 * proxy.ts — ด่านแรกที่ทุก request ต้องผ่าน  [Lab 2 → Lab 4 → Lab 6]
 *
 * หมายเหตุเรื่องชื่อไฟล์: Next.js 16 เปลี่ยนชื่อจาก `middleware.ts` เป็น `proxy.ts`
 * (`export function proxy()` + `export const config`) — ของเดิมยังใช้ได้แต่เป็น legacy
 *
 * ไฟล์นี้ทำ 4 หน้าที่:
 *   1) ใส่ security headers ทุก response
 *   2) สร้าง CSP nonce ต่อ request
 *   3) เด้ง login ถ้า session ไม่ valid (JWT-first)
 *   4) แจก CSRF token ให้ client ที่ยังไม่มี
 *
 * ★ ข้อที่ต้องจำให้ขึ้นใจ: ไฟล์นี้เป็น **ด่าน UX** (พาผู้ใช้ไปหน้าที่ถูก)
 *   ด่านความปลอดภัยจริงอยู่ที่ API (`withAuth`) เสมอ — ห้ามพึ่ง proxy.ts อย่างเดียว
 *   เพราะผู้โจมตียิง /api/... ตรง ๆ ได้โดยไม่ผ่านหน้าเว็บ
 *
 * ⚠️ ไฟล์นี้ทำงานกับแทบทุก request — ทำให้เบาที่สุด: ไม่อ่านไฟล์ ไม่ต่อ DB ไม่เขียน log ที่นี่
 *    (Next 16 รัน proxy บน Node.js แล้ว import ได้ทุกอย่าง แต่ทุกมิลลิวินาทีที่เพิ่ม = ทุกหน้าช้าลง)
 */
import { NextResponse, type NextRequest } from 'next/server';
import { decryptSession } from '@/libs/token';

/** หน้าที่ต้อง login ก่อนถึงจะเข้าได้ */
const PROTECTED_PATHS = ['/home', '/admin'];
/** หน้าที่ login แล้วไม่ควรเข้าอีก (เด้งกลับ /home) */
const AUTH_PATHS = ['/login'];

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
    : `'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline'`;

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

  // ต้องส่ง CSP เข้าไปทาง **request headers** ด้วย
  // Next จะอ่าน nonce จาก header ตัวนี้ แล้วแปะใส่ <script> ที่มันสร้างเองอัตโนมัติ
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  // ---------------------------------------------------------------------------
  // 3) เด้ง login ถ้า session ไม่ผ่าน   [Lab 4]
  // ---------------------------------------------------------------------------
  const session = await decryptSession(req.cookies.get('SESSION')?.value);
  // STRICT: ถือว่า "ผ่าน" เฉพาะ session ที่ login เต็มรูปแบบเท่านั้น
  // token ขั้นกู้บัญชี (otp-required/password-reset) เข้าหน้า /home ไม่ได้
  const isFullyAuthenticated = session?.step === 'authenticated';

  const isProtected = PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthPage = AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  let res: NextResponse;
  if (isProtected && !isFullyAuthenticated) {
    res = NextResponse.redirect(new URL('/login', req.url));
  } else if (isAuthPage && isFullyAuthenticated) {
    res = NextResponse.redirect(new URL('/home', req.url));
  } else {
    res = NextResponse.next({ request: { headers: requestHeaders } });
  }

  // ---------------------------------------------------------------------------
  // 2) Security headers — ใส่ทุก response รวมทั้ง redirect   [Lab 2]
  // ---------------------------------------------------------------------------
  res.headers.set('Content-Security-Policy', csp);
  res.headers.set('X-Frame-Options', 'DENY');                 // clickjacking (CWE-1021)
  res.headers.set('X-Content-Type-Options', 'nosniff');       // กันเบราว์เซอร์เดา MIME type เอง
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin'); // กัน URL เรารั่วไปเว็บอื่น
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // HSTS: บังคับ HTTPS ครั้งต่อ ๆ ไป — ใส่เฉพาะ production
  // (ใส่ตอน dev แล้วเบราว์เซอร์จะจำ localhost เป็น https ยาว 2 ปี แก้ยากมาก)
  if (process.env.NODE_ENV === 'production') {
    res.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }

  // ---------------------------------------------------------------------------
  // 4) แจก CSRF token ถ้ายังไม่มี   [Lab 6]
  //    httpOnly:false โดยเจตนา — client ต้องอ่านค่าไปแนบ header `x-csrf-token`
  //    ตัวป้องกัน session จริงคือ SESSION cookie ที่ httpOnly
  // ---------------------------------------------------------------------------
  if (!req.cookies.get('CSRF_TOKEN')) {
    res.cookies.set('CSRF_TOKEN', crypto.randomUUID(), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
  }

  return res;
}

/**
 * matcher — บอกว่า proxy นี้ทำงานกับ path ไหนบ้าง
 * ยกเว้น static asset ออกไป (ไม่ต้องเสียเวลาถอด JWE ให้ไฟล์รูป)
 * ⚠️ ระวัง: อะไรที่หลุดจาก matcher = ไม่มี security header ติดไปด้วย
 */
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.well-known).*)'],
};
