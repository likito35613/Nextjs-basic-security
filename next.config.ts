import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

/**
 * next.config.ts — ตั้งค่าโปรเจคให้ปลอดภัยตั้งแต่วันแรก (ตั้งครั้งเดียว)  [Lab 1]
 */
const nextConfig: NextConfig = {
  // ซ่อน header `X-Powered-By: Next.js` — ลดข้อมูลที่ผู้โจมตีใช้เลือกช่องโหว่ (CWE-200)
  poweredByHeader: false,

  // ไม่ต้อง generate AGENTS.md/CLAUDE.md อัตโนมัติ — คอร์สนี้ไม่ได้ใช้
  agentRules: false,

  // build ออกมาเป็นชุดที่ deploy ได้ด้วยตัวเอง (PM2 / Docker) — ไม่ต้องยก node_modules ทั้งก้อนขึ้น server
  output: 'standalone',

  // แพ็กเกจที่ต้องรันเป็น Node module จริง ๆ ห้าม bundle
  // (pino เขียนไฟล์ด้วย fs, ส่วน mssql/tedious ใช้ native socket)
  serverExternalPackages: ['pino', 'pino-pretty'],
};

/**
 * next-intl ต้องรู้ว่าไฟล์ตั้งค่าภาษาอยู่ที่ไหน  [Lab 10]
 * plugin ตัวนี้แค่ผูก path ของ i18n/request.ts เข้ากับ build — ไม่ได้แตะค่าอื่นที่เราตั้งไว้
 */
const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

export default withNextIntl(nextConfig);
