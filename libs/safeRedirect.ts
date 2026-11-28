/**
 * libs/safeRedirect.ts — กัน open redirect  [Lab 7]
 * OWASP A01:2025 Broken Access Control · CWE-601 URL Redirection to Untrusted Site
 *
 * ปัญหา: `/login?return_url=https://evil.example/phish` — ผู้ใช้เห็นโดเมนเราตอนกดลิงก์
 * แต่พอ login เสร็จโดนพาไปหน้าปลอมที่หน้าตาเหมือนเรา
 *
 * กฎของโปรเจคนี้: **ไม่รับ URL เต็มจาก client เด็ดขาด**
 *   - รับได้เฉพาะ path ภายในที่ขึ้นต้นด้วย `/` และไม่ใช่ `//` (protocol-relative)
 *   - ถ้าต้องรีไดเรกต์ออกนอกระบบจริง ๆ ให้ client ส่ง "รหัสปลายทาง" แล้ว server
 *     ไปเปิดตาราง allowlist เอง — URL จริงอยู่ฝั่ง server เท่านั้น
 */
const DEFAULT_PATH = '/home';

/** ทะเบียนปลายทางภายนอกที่อนุญาต — ของจริงควรเก็บใน DB/config ไม่ใช่ให้ client ส่ง URL มา */
const EXTERNAL_ALLOWLIST: Record<string, string> = {
  portal: 'https://www.tu.ac.th/',
};

export function safeInternalPath(input: string | null | undefined): string {
  if (!input) return DEFAULT_PATH;
  // ต้องขึ้นต้นด้วย / ตัวเดียว และห้ามมี \ (บางเบราว์เซอร์ตีความ \\evil.com เป็น //evil.com)
  if (!input.startsWith('/') || input.startsWith('//') || input.includes('\\')) return DEFAULT_PATH;
  // กัน `/%2F%2Fevil.com` และ path traversal
  const decoded = decodeURIComponent(input);
  if (decoded.startsWith('//') || decoded.includes('..')) return DEFAULT_PATH;
  return input;
}

export function resolveExternalTarget(key: string | null | undefined): string | null {
  if (!key) return null;
  return EXTERNAL_ALLOWLIST[key] ?? null;
}
