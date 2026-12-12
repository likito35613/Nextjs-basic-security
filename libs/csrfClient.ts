/**
 * libs/csrfClient.ts — ใช้ฝั่งหน้าเว็บ: อ่าน CSRF_TOKEN แล้วทำเป็น header แนบไปกับ request  [Lab 6]
 *
 * proxy.ts แจก cookie CSRF_TOKEN แบบ httpOnly:false (โดยเจตนา) → JavaScript ของเราอ่านได้
 * หน้าเว็บต้องแนบค่านี้กลับไปใน header `x-csrf-token` ทุกครั้งที่ POST / PUT / PATCH / DELETE
 * withCSRF ฝั่ง server จะเทียบ cookie กับ header — ตรงกันจึงผ่าน
 *
 * ใช้:  headers: { 'Content-Type': 'application/json', ...csrfHeader() }
 */
export function csrfHeader(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)CSRF_TOKEN=([^;]*)/);
  return { 'x-csrf-token': match?.[1] ? decodeURIComponent(match[1]) : '' };
}
