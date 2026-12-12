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
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Secure Next.js Workshop',
  description: 'ตัวอย่างระบบ Next.js ที่ทำตาม Secure Development Guideline',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();                     // ภาษาที่ผ่าน allowlist แล้ว (จาก i18n/request.ts)
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
