/**
 * app/home/page.tsx — Server Component  [Lab 4]
 * อ่านบัตรจาก cookie ฝั่ง server โดยตรง — ไม่มีข้อมูลผู้ใช้ใน localStorage แล้ว
 *
 * proxy.ts พาคนที่ยังไม่ login ไป /login อยู่แล้ว แต่หน้านี้ตรวจซ้ำอีกชั้น
 * — ถ้าวันหนึ่งมีคนแก้ matcher พลาดจนหน้านี้หลุดจาก proxy ระบบต้องไม่พัง
 */
import { redirect } from 'next/navigation';
import { getSession } from '@/libs/session';

export default async function HomePage() {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <main>
      <h1>สวัสดี {session.username}</h1>
      <p className="muted">คุณเข้าสู่ระบบแล้ว — หน้านี้ถูกป้องกัน 2 ชั้น (proxy.ts + ตรวจซ้ำในหน้านี้)</p>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>ข้อมูลในบัตร (session) ของคุณ</h2>
        <pre>{JSON.stringify(
          {
            username: session.username,
            role: session.role,
            expiresAt: new Date(session.exp * 1000).toISOString(),
          },
          null,
          2,
        )}</pre>
        <p className="muted">
          ค่าเหล่านี้อยู่ในบัตรที่ <b>เข้ารหัสแล้ว</b> — ลอง copy ค่า cookie SESSION
          ไปวางใน jwt.io จะอ่านไม่ออก เพราะเป็น JWE ไม่ใช่ JWS
        </p>
      </div>

      <div className="row" style={{ marginTop: 24 }}>
        <a href="/api/auth/logout">ออกจากระบบ</a>
      </div>
    </main>
  );
}
