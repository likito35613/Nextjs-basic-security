/**
 * i18n/request.ts — บอก next-intl ว่าจะเอาภาษาและข้อความมาจากไหน  [Lab 10]
 *
 * ระบบนี้เก็บภาษาไว้ใน cookie ไม่ผูกกับ URL
 * (ดูเหตุผลและวิธีแบบผูกกับ URL ได้ในภาคผนวกของสไลด์วันที่ 2)
 *
 * ★★★ เทียบกับตัวอย่างในเอกสารทางการของ next-intl
 *
 *   // เอกสารทางการเขียนไว้แบบนี้
 *   const locale = store.get('locale')?.value || 'en';
 *   messages: (await import(`../messages/${locale}.json`)).default
 *
 * ตัวอย่างนั้นเขียนให้สั้นที่สุดเพื่อให้เข้าใจง่าย แต่มีปัญหาที่ต้องแก้ก่อนขึ้น production:
 * มันเอา **ค่าจาก cookie ที่ผู้ใช้แก้เองได้** ไปต่อเป็น path ของไฟล์โดยไม่ตรวจอะไรเลย
 *
 * เราจึงเพิ่มด่าน `resolveLocale()` เข้าไปหนึ่งบรรทัด — ค่าที่ไม่อยู่ใน allowlist
 * จะตกกลับไปใช้ภาษาเริ่มต้นเสมอ ไม่ทำให้แอปพัง และไม่มีทางหลุดออกนอกโฟลเดอร์ messages/
 */
import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LOCALE_COOKIE, resolveLocale } from '@/libs/locale';

export default getRequestConfig(async () => {
  const raw = (await cookies()).get(LOCALE_COOKIE)?.value;

  // ★ บรรทัดที่เอกสารทางการไม่มี — ตรวจก่อนเอาไปใช้เสมอ
  const locale = resolveLocale(raw);

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
