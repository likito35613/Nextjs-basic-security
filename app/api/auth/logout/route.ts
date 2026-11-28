import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/libs/session';

export async function GET() {
  const res = NextResponse.redirect(new URL('/login', process.env.APP_URL ?? 'http://localhost:3000'));
  clearSessionCookie(res);
  return res;
}
