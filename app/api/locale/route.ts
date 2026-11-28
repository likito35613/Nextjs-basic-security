/**
 * POST /api/locale — เปลี่ยนภาษาที่ผู้ใช้เลือก  [Lab 10]
 *
 * ★ จุดสอน: การเปลี่ยนภาษา "ดูไม่อันตราย" แต่มันคือ **การเปลี่ยนสถานะ**
 *   จึงต้องผ่าน guard ชุดเดียวกับ endpoint อื่นทุกตัว ไม่มีข้อยกเว้น
 *
 * เอกสารทางการของ next-intl แนะนำให้ใช้ Server Action ซึ่งก็ทำได้
 * แต่โปรเจคนี้ใช้ apiHandler chain เป็นแบบแผนเดียวทั้งระบบ — ทำแบบเดียวกันจะได้ไม่มีข้อยกเว้นให้จำ
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiSuccess } from '@/libs/apiResponse';
import { withRateLimit } from '@/libs/withRateLimit';
import { withCSRF } from '@/libs/withCSRF';
import { withZod } from '@/libs/withZod';
import { localeSchema, type LocaleInput } from '@/libs/schemas';
import { LOCALE_COOKIE } from '@/libs/locale';
import { logger } from '@/libs/logger';
import { logCtx } from '@/libs/logCtx';

export const POST = apiHandler(
  withRateLimit({ limit: 20, window: '1 m' }),
  withCSRF(),                    // เปลี่ยนสถานะ = ต้องมีเสมอ
  // ไม่มี withAuth — คนที่ยังไม่ login ก็ต้องเลือกภาษาหน้า login ได้
  withZod(localeSchema),         // z.enum = ด่านตรวจ allowlist ในตัว
  async (req, _ctx, shared) => {
    const { locale } = shared.body as LocaleInput;

    const res = apiSuccess({ locale });

    res.cookies.set(LOCALE_COOKIE, locale, {
      // ★ เทียบกับ cookie อีก 2 ตัวในระบบ — เลือก flag ตาม "หน้าที่" ของ cookie
      //   SESSION      httpOnly: true  · JS ห้ามแตะ เพราะเป็นบัตรผ่าน
      //   CSRF_TOKEN   httpOnly: false · JS ต้องอ่านไปแนบ header
      //   LOCALE       httpOnly: true  · มีแต่ server ที่อ่าน (ตอน render) → ปิดไปเลย
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,   // 1 ปี — เป็นค่าตั้งค่าส่วนตัว ไม่ใช่ความลับ เก็บยาวได้
    });

    logger.info({ ...logCtx(req), newLocale: locale }, 'locale: changed');
    return res;
  },
);
