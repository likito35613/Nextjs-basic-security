import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import './globals.css';

/**
 * ★★★ บรรทัดที่สำคัญที่สุดในโปรเจคนี้  [Lab 3] ★★★
 *
 * CSP nonce ถูกสร้างใหม่ทุก request — แต่หน้าที่ Next prerender เป็น static
 * ถูกสร้างไว้ตั้งแต่ตอน build ซึ่งยังไม่มี request ⇒ ไม่มี nonce ⇒ script ของหน้านั้นโดน CSP บล็อกทั้งหน้า
 *
 * `force-dynamic` บังคับให้ทุกหน้า render ใหม่ทุก request → ได้ nonce ทุกครั้ง
 * (หน้าหลัง auth ไม่ควรถูก cache แบบ static อยู่แล้ว จึงไม่เสียอะไร)
 *
 * ลบบรรทัดนี้ออกแล้ว `npm run build && npm start` ดูได้เลย — script ทุกตัวโดนบล็อก หน้าแสดงได้แต่กดอะไรไม่ได้ และ Console ขึ้น CSP error
 * (หลัง Lab 9 จะไม่พัง เพราะ layout อ่าน cookie ภาษาด้วย getLocale() ทำให้ Next render ใหม่ทุกครั้งอยู่แล้ว
 *  แต่ยังต้องคงบรรทัดนี้ไว้ — ถ้าวันหนึ่งเลิกอ่าน cookie หน้าจะกลับไปพังทันทีโดยไม่มีใครรู้ตัว)
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Secure Next.js Workshop',
  description: 'ตัวอย่างระบบ Next.js ที่ทำตาม Secure Development Guideline',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // อ่านภาษาที่ผ่าน allowlist แล้วจาก i18n/request.ts
  const locale = await getLocale();

  return (
    // ★ lang ต้องเปลี่ยนตามภาษาจริง — โปรแกรมอ่านหน้าจอและการตัดคำของเบราว์เซอร์ใช้ค่านี้
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
