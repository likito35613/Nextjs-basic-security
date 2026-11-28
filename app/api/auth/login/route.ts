/**
 * POST /api/auth/login — หลัง Lab 4
 * ตอนนี้ออก session เป็น JWE ใส่ cookie ที่มี flag ครบแล้ว
 * แต่ยังไม่มี rate-limit / CSRF / zod — Lab 5-6 จะจัดการให้เป็นระเบียบ
 */
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { findUser } from '@/data/users';
import { setSessionCookie } from '@/libs/session';

export async function POST(req: Request) {
  const { username, password } = await req.json();

  const user = findUser(username ?? '');
  const match = user ? await bcrypt.compare(password ?? '', user.passwordHash) : false;

  if (!user || !match) {
    // ข้อความเดียวกันทั้งกรณีไม่มี user และรหัสผ่านผิด → กัน user enumeration
    return NextResponse.json({ ok: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
  }

  const res = NextResponse.json({ ok: true, user: { username: user.username, role: user.role } });
  // ผูก role/src ไว้ที่ claim ของ token ตั้งแต่ประตูแรก
  await setSessionCookie(res, {
    username: user.username,
    role: user.role,
    step: 'authenticated',
    src: 'password-login',
  });
  return res;
}
