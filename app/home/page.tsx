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
import { getSession } from '@/libs/session';
import LogoutButton from './LogoutButton';

export default async function HomePage() {
  const session = await getSession();
  if (!session || session.step !== 'authenticated') redirect('/login');

  return (
    <main>
      <h1>สวัสดี {session.username}</h1>
      <p className="muted">คุณเข้าสู่ระบบแล้ว — หน้านี้ถูกป้องกัน 2 ชั้น (proxy.ts + ตรวจซ้ำใน page)</p>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Claim ใน session token ของคุณ</h2>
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
        {session.role === 'admin' && <Link href="/admin">ไปหน้า Admin</Link>}
        <LogoutButton />
      </div>
    </main>
  );
}
