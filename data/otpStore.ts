/**
 * data/otpStore.ts — เก็บ OTP ชั่วคราวแบบ in-memory (ของจริงใช้ Redis + TTL)
 * โจทย์ด้านความปลอดภัยที่สาธิตไว้ในนี้:
 *   - OTP มีอายุ (หมดอายุแล้วใช้ไม่ได้)
 *   - จำกัดจำนวนครั้งที่เดาผิด (กัน brute force OTP 6 หลัก = 1 ล้านความเป็นไปได้)
 *   - ใช้แล้วต้องทิ้งทันที (one-time จริง ๆ)
 */
import 'server-only';

type OtpEntry = { code: string; expiresAt: number; attempts: number };

const store = new Map<string, OtpEntry>();
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function issueOtp(username: string): string {
  // ใช้ crypto.getRandomValues ไม่ใช่ Math.random (CWE-338: PRNG เดาได้)
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const code = String((buf[0] ?? 0) % 1_000_000).padStart(6, '0');
  store.set(username, { code, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
  return code;
}

export type OtpResult = 'ok' | 'not-found' | 'expired' | 'too-many-attempts' | 'mismatch';

export function verifyOtp(username: string, code: string): OtpResult {
  const entry = store.get(username);
  if (!entry) return 'not-found';
  if (entry.expiresAt <= Date.now()) {
    store.delete(username);
    return 'expired';
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    store.delete(username);
    return 'too-many-attempts';
  }
  entry.attempts += 1;
  if (entry.code !== code) return 'mismatch';
  store.delete(username); // ใช้แล้วทิ้งทันที
  return 'ok';
}
