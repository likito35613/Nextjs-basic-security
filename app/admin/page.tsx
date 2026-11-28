/**
 * app/admin/page.tsx — ตรวจ role ฝั่ง server
 * ⚠️ การ "ซ่อนปุ่ม" ฝั่ง client ไม่ใช่การป้องกัน — ผู้ใช้พิมพ์ /admin เองได้
 *    ด่านจริงคือบรรทัด redirect ข้างล่าง และ withAuth({ role: 'admin' }) ที่ API
 */
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/libs/session';
import { listUsers } from '@/data/users';

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.step !== 'authenticated') redirect('/login');
  if (session.role !== 'admin') redirect('/home');

  return (
    <main>
      <h1>หน้าผู้ดูแลระบบ</h1>
      <div className="card">
        <pre>{JSON.stringify(listUsers(), null, 2)}</pre>
        <p className="muted">
          สังเกตว่า <code>listUsers()</code> ไม่คืน passwordHash / id_card / birthdate ออกมาเลย —
          ข้อมูลอ่อนไหวไม่ควรออกจาก server ถ้าหน้าจอไม่ได้ใช้
        </p>
      </div>
      <p style={{ marginTop: 24 }}><Link href="/home">← กลับหน้าหลัก</Link></p>
    </main>
  );
}
