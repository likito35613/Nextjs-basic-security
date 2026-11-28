/**
 * app/home/page.tsx — Server Component
 *
 * ★ สังเกต: หน้านี้อ่าน session จาก cookie **ฝั่ง server** โดยตรง
 *   ไม่มีการส่ง token มาที่ browser เลย และไม่มี useState/useEffect ให้ต้องกังวลว่าข้อมูลจะรั่ว
 *
 * ★ proxy.ts เด้งคนที่ไม่ได้ login ออกไปแล้วก็จริง แต่หน้านี้ยังตรวจซ้ำอยู่ดี
 *   — defense in depth: ถ้าใครแก้ matcher พลาดจนหน้านี้หลุดจาก proxy ระบบต้องไม่พัง
 */
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { getSession } from '@/libs/session';
import LogoutButton from './LogoutButton';
import LocaleSwitcher from '@/app/components/LocaleSwitcher';

export default async function HomePage() {
  const session = await getSession();
  if (!session || session.step !== 'authenticated') redirect('/login');

  // ใน Server Component ใช้ getTranslations (เป็น async) แทน useTranslations
  const t = await getTranslations('home');

  return (
    <main>
      <h1>{t('greeting', { username: session.username })}</h1>
      <p className="muted">{t('description')}</p>
      <LocaleSwitcher />

      <div className="card">
        <h2 style={{ marginTop: 0 }}>{t('claims')}</h2>
        <pre>{JSON.stringify(
          {
            username: session.username,
            role: session.role,
            step: session.step,
            src: session.src,
            expiresAt: new Date(session.exp * 1000).toISOString(),
          },
          null,
          2,
        )}</pre>
        <p className="muted">
          ค่าเหล่านี้อยู่ใน token ที่ <b>เข้ารหัสแล้ว</b> — ลอง copy ค่า cookie SESSION
          ไปวางใน jwt.io ดูได้ จะอ่านไม่ออกเพราะเป็น JWE ไม่ใช่ JWS
        </p>
      </div>

      <div className="row" style={{ marginTop: 24 }}>
        {session.role === 'admin' && <Link href="/admin">{t('adminLink')}</Link>}
        <LogoutButton />
      </div>
    </main>
  );
}
