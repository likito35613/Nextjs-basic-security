/**
 * libs/token.ts — Session token: เข้ารหัสด้วย JWE แล้ว encode ก่อนใส่ cookie  [Lab 4]
 * OWASP A04:2025 Cryptographic Failures
 *
 * ★ ไฟล์นี้ตั้งใจให้เป็น "pure" — ไม่ import 'server-only' ไม่ใช้ fs/next/headers
 *    ใช้แค่ Web Crypto + jose → proxy.ts และ tests เรียกใช้ได้ และย้ายไปรันที่ไหนก็ได้
 *    (รวมถึง Edge runtime ถ้าวันหน้าต้องใช้ middleware.ts แบบเดิม)
 */
import { EncryptJWT, jwtDecrypt } from 'jose';

/** ขั้นของ flow — "ความจริง" ว่า token ใบนี้ทำอะไรได้บ้าง ถูกผูกไว้ที่ token ไม่ใช่ที่ client */
export type SessionStep =
  | 'authenticated'  // login เต็มรูปแบบ
  | 'otp-required'   // ผ่านการขอ OTP แล้ว รอกรอก OTP  (สิทธิ์ต่ำมาก)
  | 'password-reset'; // ยืนยัน OTP แล้ว ตั้งรหัสใหม่ได้ (สิทธิ์ต่ำ ใช้ได้ครั้งเดียว)

export type SessionClaims = {
  username: string;
  role: 'user' | 'admin';
  step: SessionStep;
  /** ที่มาของ session — ผูกไว้ที่ token ตั้งแต่ประตูแรก ไม่รับค่านี้จาก client ซ้ำ */
  src: string;
};

export type VerifiedSession = SessionClaims & { exp: number; iat: number };

/**
 * ได้ key ขนาด 32 ไบต์จาก JWT_SECRET (SHA-256)
 * ใช้ crypto.subtle เพราะมีทั้งบน Edge และ Node ≥ 18 — เขียนครั้งเดียวใช้ได้ทั้งสองที่
 */
async function getKey(): Promise<Uint8Array> {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return new Uint8Array(digest);
}

/**
 * hex-encode ก่อนใส่ cookie
 * เหตุผล: JWE เป็น base64url ซึ่งมี `-` `_` `.` ปนอยู่ — WAF บางตัวมองว่าเป็น signature ของ SQLi
 * แล้วบล็อก request ทิ้งทั้งใบ · แปลงเป็น hex (0-9a-f) จบปัญหา แลกกับขนาดโตขึ้น 2 เท่า
 */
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

/**
 * สร้าง session token
 * ใช้ `EncryptJWT` = **เข้ารหัส** ไม่ใช่แค่ sign
 * ต่างกันตรงไหน: JWS (sign) ใครก็ถอด base64 อ่าน claim ได้ · JWE (encrypt) อ่านไม่ออกถ้าไม่มี key
 */
export async function encryptSession(
  claims: SessionClaims,
  ttlSeconds: number,
): Promise<string> {
  const key = await getKey();
  const now = Math.floor(Date.now() / 1000);
  return new EncryptJWT({ ...claims })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt(now)
    .setExpirationTime(now + ttlSeconds)
    .encrypt(key);
}

/**
 * ถอด + ตรวจ session จากค่าใน cookie
 * คืน `null` ทุกกรณีที่ผิดพลาด — **fail secure**: ถอดไม่ได้ = ไม่มีสิทธิ์ ไม่ใช่ "ผ่านไปก่อน"
 */
export async function decryptSession(
  cookieValue: string | undefined,
): Promise<VerifiedSession | null> {
  if (!cookieValue) return null;
  try {
    const key = await getKey();
    const { payload } = await jwtDecrypt(decodeCookieToken(cookieValue), key);
    // jose ตรวจ exp ให้แล้ว แต่เราตรวจซ้ำอีกชั้น (defense in depth)
    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (typeof payload.username !== 'string' || typeof payload.step !== 'string') return null;
    return payload as unknown as VerifiedSession;
  } catch {
    return null;
  }
}
