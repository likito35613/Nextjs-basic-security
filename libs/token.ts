/**
 * libs/token.ts — สร้างและตรวจ "บัตรผ่าน" (session token)  [Lab 4]
 * OWASP A04:2025 Cryptographic Failures
 *
 * ไฟล์นี้มี 4 ส่วน
 *   ① รูปแบบข้อมูลในบัตร        SessionClaims · VerifiedSession
 *   ② กุญแจ                     getKey()
 *   ③ แปลงบัตรเป็นเลขฐาน 16       encodeCookieToken() · decodeCookieToken()
 *   ④ ออกบัตร / ตรวจบัตร          encryptSession() · decryptSession()
 *
 * ★ ไฟล์นี้ตั้งใจให้ "สะอาด" — ไม่ import 'server-only' ไม่ใช้ fs / next/headers
 *   ใช้แค่ Web Crypto + jose → proxy.ts · API · ไฟล์เทส เรียกใช้ได้หมด
 */
import { EncryptJWT, jwtDecrypt } from 'jose';

// ─────────────────────────────────────────────────────────────────────────────
// ① รูปแบบข้อมูลในบัตร
// ─────────────────────────────────────────────────────────────────────────────

/** ข้อมูลที่เราใส่ลงในบัตร (เรียกว่า claim) */
export type SessionClaims = {
  username: string;
  role: 'user' | 'admin';
};

/** บัตรที่ตรวจผ่านแล้ว = claim + เวลาออกบัตร (iat) + เวลาหมดอายุ (exp) */
export type VerifiedSession = SessionClaims & { exp: number; iat: number };

// ─────────────────────────────────────────────────────────────────────────────
// ② กุญแจ — แปลง JWT_SECRET ให้เป็นกุญแจขนาด 32 ไบต์ (SHA-256)
//    crypto.subtle เป็น Web API มาตรฐาน ไม่ต้อง import (มีทั้ง Node.js และ Edge)
// ─────────────────────────────────────────────────────────────────────────────
async function getKey(): Promise<Uint8Array> {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set'); // ไม่มีกุญแจ = หยุดทันที
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return new Uint8Array(digest);
}

// ─────────────────────────────────────────────────────────────────────────────
// ③ แปลงบัตรเป็นเลขฐาน 16 (0-9 a-f) ก่อนใส่ cookie
//    บัตร JWE มีตัว - _ . ปนอยู่ — WAF บางตัวเข้าใจผิดว่าเป็น SQL injection แล้วบล็อกทิ้ง
//    แปลงเป็นเลขฐาน 16 แล้วปัญหานี้หายไป (แลกกับขนาดใหญ่ขึ้น 2 เท่า)
// ─────────────────────────────────────────────────────────────────────────────
export function encodeCookieToken(jwe: string): string {
  return Array.from(new TextEncoder().encode(jwe))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function decodeCookieToken(hex: string): string {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

// ─────────────────────────────────────────────────────────────────────────────
// ④-ก ออกบัตร — ใช้ตอน login สำเร็จ (เรียกจาก libs/session.ts)
//      EncryptJWT = "เข้ารหัส" (JWE) ไม่ใช่แค่เซ็น (JWS) → คนที่ไม่มีกุญแจอ่านข้างในไม่ได้
// ─────────────────────────────────────────────────────────────────────────────
export async function encryptSession(
  claims: SessionClaims,
  ttlSeconds: number,
): Promise<string> {
  const key = await getKey();
  const now = Math.floor(Date.now() / 1000);
  return new EncryptJWT({ ...claims })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' }) // ใช้กุญแจตรง ๆ · เข้ารหัส AES-256-GCM
    .setIssuedAt(now)                                    // เวลาออกบัตร
    .setExpirationTime(now + ttlSeconds)                 // ★ วันหมดอายุ — ต้องมีเสมอ
    .encrypt(key);
}

// ─────────────────────────────────────────────────────────────────────────────
// ④-ข ตรวจบัตร — ใช้ทุก request (เรียกจาก proxy.ts และ libs/session.ts)
//      ผิดพลาดทุกกรณี → คืน null = "ไม่มีบัตร" (fail secure: สงสัยไว้ก่อน ไม่ปล่อยผ่าน)
// ─────────────────────────────────────────────────────────────────────────────
export async function decryptSession(
  cookieValue: string | undefined,
): Promise<VerifiedSession | null> {
  if (!cookieValue) return null;                                   // ไม่มี cookie
  try {
    const key = await getKey();
    const { payload } = await jwtDecrypt(decodeCookieToken(cookieValue), key); // ถูกแก้ / กุญแจผิด → throw
    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null; // หมดอายุ
    if (typeof payload.username !== 'string') return null;         // ข้อมูลไม่ครบ
    return payload as unknown as VerifiedSession;
  } catch {
    return null;                                                   // ถอดไม่ได้ = ไม่ผ่าน
  }
}
