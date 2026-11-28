/**
 * libs/logCategory.ts — ตัวตัดสินว่า log บรรทัดหนึ่งควรไปอยู่ไฟล์ไหน  [Lab 8]
 *
 * แยกออกมาจาก logCategoryStream.ts เพราะเป็น **pure function** ที่ต้องมีเทสครอบ
 * (logCategoryStream.ts import 'server-only' + fs จึงเอาไปรันใน test runner ตรง ๆ ไม่ได้)
 *
 * เดา category จาก log record
 *   1) ถ้ามี field `cat` ใช้ค่านั้น
 *   2) ไม่งั้นตัด token แรกของ msg ก่อนเจอ `:` `/` หรือช่องว่าง
 *      "login: success"          → login
 *      "reset-password: failed"  → reset-password
 *      "security: csrf mismatch" → security
 *
 * ⇒ กติกาของโปรเจค: ตั้งชื่อ msg ให้ขึ้นต้นด้วยประเภทเสมอ ในรูป '<event>: <detail>'
 *
 * ★ การ sanitize ท้ายฟังก์ชันสำคัญมาก: ค่านี้จะถูกเอาไปเป็น **ชื่อโฟลเดอร์**
 *   ถ้าปล่อย `../../` ผ่านไปได้ = path traversal เขียนไฟล์นอกโฟลเดอร์ log (CWE-22)
 */
const MAX_CATEGORY_LENGTH = 40;

export function resolveCategory(record: { cat?: unknown; msg?: unknown }): string {
  const raw =
    (typeof record.cat === 'string' && record.cat) ||
    String(record.msg ?? '').split(/[:/\s]/)[0] ||
    'app';
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')  // เหลือแค่ a-z 0-9 และ - เท่านั้น
      .replace(/^-+|-+$/g, '')
      .slice(0, MAX_CATEGORY_LENGTH) || 'app'
  );
}
