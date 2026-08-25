'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { APP_NAME, API_SECRET_KEY } from '@/libs/config';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // ส่ง API key ไปกับ request เพื่อให้ backend รู้ว่ามาจากแอปเรา
        'x-api-key': API_SECRET_KEY,
        'x-analytics': process.env.NEXT_PUBLIC_ANALYTICS_KEY ?? '',
      },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!data.ok) {
      setError(data.message ?? 'เข้าสู่ระบบไม่สำเร็จ');
      return;
    }
    // เก็บข้อมูลผู้ใช้ไว้ที่ localStorage เพื่อให้หน้าอื่นอ่านได้
    localStorage.setItem('user', JSON.stringify(data.user));
    router.push('/home');
  }

  return (
    <main>
      <h1>เข้าสู่ระบบ — {APP_NAME}</h1>
      <p className="muted">ทดลองด้วย somchai / Passw0rd!123</p>
      <form className="card" onSubmit={onSubmit}>
        <label htmlFor="username">ชื่อผู้ใช้</label>
        <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />

        <label htmlFor="password">รหัสผ่าน</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

        {error && <p className="error">{error}</p>}
        <button type="submit">เข้าสู่ระบบ</button>
      </form>
    </main>
  );
}
