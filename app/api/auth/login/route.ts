/**
 * POST /api/auth/login — หลัง Lab 4
 * รหัสผ่านถูก → ออกบัตร (JWE) ใส่ cookie SESSION ที่มี flag ครบ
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
    // ข้อความเดียวกันทั้งกรณีไม่มีผู้ใช้และรหัสผ่านผิด → ผู้โจมตีเดาไม่ได้ว่ามีชื่อนี้ในระบบไหม
    return NextResponse.json({ ok: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
  }

  const res = NextResponse.json({ ok: true, user: { username: user.username, role: user.role } });
  // role มาจากข้อมูลในระบบ ไม่รับจาก client
  await setSessionCookie(res, { username: user.username, role: user.role });
  return res;
}
