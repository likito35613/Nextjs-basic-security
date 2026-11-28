'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type User = { username: string; role: string; email: string; id_card: string; birthdate: string };

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('user');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- โค้ดเดิมที่ยังไม่ปลอดภัย Lab 4 จะลบทิ้งทั้งก้อน
    if (raw) setUser(JSON.parse(raw));
  }, []);

  if (!user) {
    return (
      <main>
        <h1>ยังไม่ได้เข้าสู่ระบบ</h1>
        <p><Link href="/login">ไปหน้าเข้าสู่ระบบ</Link></p>
      </main>
    );
  }

  return (
    <main>
      <h1>สวัสดี {user.username}</h1>
      <div className="card">
        <pre>{JSON.stringify(user, null, 2)}</pre>
      </div>
      <button
        className="ghost"
        onClick={() => { localStorage.removeItem('user'); location.href = '/login'; }}
      >
        ออกจากระบบ
      </button>
    </main>
  );
}
