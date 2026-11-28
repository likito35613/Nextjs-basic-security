/**
 * libs/locale.ts — รายชื่อภาษาที่ระบบรองรับ  [Lab 10]
 *
 * ★ ไฟล์นี้คือ **allowlist ของภาษา** — เป็นหัวใจด้านความปลอดภัยของทั้งเรื่อง i18n
 *
 * เหตุผล: ค่าภาษาถูกเก็บใน cookie ซึ่ง **ผู้ใช้แก้เองได้** แล้วเราเอาค่านั้นไปต่อเป็น
 * path ของไฟล์ข้อความ (`messages/<locale>.json`)
 * ถ้าไม่ตรวจก่อน = เอาค่าที่ผู้ใช้กำหนดเองไปประกอบเป็นชื่อไฟล์ → path traversal (CWE-22)
 *
 * ไฟล์นี้ต้องเป็น "pure" — ไม่ import อะไรเลย เพราะถูกใช้ทั้งฝั่ง server และ client
 */

/** ภาษาที่ระบบรองรับ — เพิ่มภาษาใหม่ต้องมาแก้ที่นี่ที่เดียว */
export const LOCALES = ['th', 'en'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'th';

/** ชื่อ cookie ที่เก็บภาษาที่ผู้ใช้เลือก */
export const LOCALE_COOKIE = 'LOCALE';

/** ชื่อภาษาที่แสดงให้ผู้ใช้เห็นบนปุ่มสลับภาษา */
export const LOCALE_LABELS: Record<Locale, string> = {
  th: 'ไทย',
  en: 'English',
};

/**
 * ★ ด่านตรวจ — ค่าที่ไม่อยู่ในรายการ ถือว่าไม่ใช่ภาษาที่รองรับ
 *
 * เขียนเป็น type guard เพื่อให้ TypeScript แคบชนิดให้ด้วย
 * หลังผ่านฟังก์ชันนี้ ค่าจะมีชนิดเป็น `Locale` ไม่ใช่ `string` อีกต่อไป
 * → เอาไปต่อ path ได้อย่างปลอดภัย และถ้าเผลอลบด่านนี้ออก TypeScript จะฟ้องทันที
 */
export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** อ่านค่าที่ไม่น่าไว้ใจ แล้วคืนภาษาที่ใช้ได้จริงเสมอ (ไม่เคยโยน error) */
export function resolveLocale(value: unknown): Locale {
  return isSupportedLocale(value) ? value : DEFAULT_LOCALE;
}
