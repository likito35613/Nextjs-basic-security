import { NextResponse } from 'next/server';
import { findUser } from '@/data/users';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  const body = await req.json();
  const { username, password } = body;

  const user = findUser(username);
  if (!user) {
    return NextResponse.json({ ok: false, message: `ไม่พบผู้ใช้ชื่อ ${username}` });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return NextResponse.json({ ok: false, message: 'รหัสผ่านไม่ถูกต้อง' });
  }

  console.log('login ok:', username, password);

  const res = NextResponse.json({ ok: true, user });
  res.cookies.set('user', username);
  return res;
}
