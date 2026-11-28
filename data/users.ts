/**
 * data/users.ts — user store แบบ in-memory สำหรับห้องเรียน
 *
 * ⚠️ ของจริงข้อมูลนี้อยู่ใน DB — ดูวิธี query อย่างปลอดภัยได้ที่ `examples/db/`
 *    เราไม่ต่อ DB จริงในคอร์สนี้เพื่อไม่ให้เสียเวลาไปกับการติดตั้ง
 *    แต่ "กฎ" ที่ต้องยึด (parameterized query, escape, ตรวจ TLS cert) เหมือนกันทุกประการ
 */
import 'server-only';
import bcrypt from 'bcryptjs';

export type UserRecord = {
  username: string;
  passwordHash: string;
  role: 'user' | 'admin';
  email: string;
  /** ตัวอย่างข้อมูลอ่อนไหว — ใช้สาธิตว่า log ต้อง redact ฟิลด์พวกนี้ */
  id_card: string;
  birthdate: string;
};

/**
 * hash ถูกคำนวณไว้ล่วงหน้าด้วย cost 12 (guideline: salt ≥ 12)
 * ที่ไม่ hash ตอน runtime เพราะ bcrypt cost 12 กิน ~250ms ต่อครั้ง — ไม่ควรทำตอน import
 *   somchai / Passw0rd!123
 *   admin   / Admin!2345
 */
const users = new Map<string, UserRecord>([
  ['somchai', {
    username: 'somchai',
    passwordHash: '$2b$12$X7gIOmIgAgj1i5SMctZHq.5i1Ssvz7sohEYmBAtu9EbQ1Vmx2waGG',
    role: 'user',
    email: 'somchai@example.ac.th',
    id_card: '1234567890123',
    birthdate: '1998-03-14',
  }],
  ['admin', {
    username: 'admin',
    passwordHash: '$2b$12$w4fnaRz/23pZoNxX5Pf69.IGEX59QBU8SZ8PCsRKmVsGIkPHFxx4e',
    role: 'admin',
    email: 'admin@example.ac.th',
    id_card: '9876543210987',
    birthdate: '1985-11-02',
  }],
]);

export function findUser(username: string): UserRecord | undefined {
  return users.get(username.toLowerCase());
}

/**
 * ตรวจรหัสผ่าน
 * ★ ทำไมต้อง compare กับ hash หลอกเมื่อไม่พบ user:
 *   ถ้า return false ทันที เวลาตอบจะเร็วกว่ากรณีที่ user มีอยู่จริง (bcrypt ใช้เวลา ~250ms)
 *   ผู้โจมตีจับเวลาแล้วรู้ได้ว่า username ไหนมีอยู่ในระบบ (user enumeration ผ่าน timing)
 */
const DUMMY_HASH = '$2b$12$X7gIOmIgAgj1i5SMctZHq.5i1Ssvz7sohEYmBAtu9EbQ1Vmx2waGG';

export async function verifyPassword(username: string, password: string): Promise<UserRecord | null> {
  const user = findUser(username);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return ok && user ? user : null;
}

export async function updatePassword(username: string, newPassword: string): Promise<boolean> {
  const user = findUser(username);
  if (!user) return false;
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  return true;
}

export function listUsers() {
  // ไม่คืน passwordHash / id_card / birthdate ออกไปทาง API (least privilege ของข้อมูล)
  return [...users.values()].map(({ username, role, email }) => ({ username, role, email }));
}
