import Link from 'next/link';

export default function Page() {
  return (
    <main>
      <h1>Secure Next.js Workshop</h1>
      <p className="muted">
        ระบบตัวอย่างที่ปลอดภัยตามมาตรฐาน OWASP Top 10:2025 — ใช้ประกอบการอบรม 12 ชั่วโมง
      </p>
      <div className="card" style={{ marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>ลองใช้งาน</h2>
        <ul>
          <li><Link href="/login">/login</Link> — เข้าสู่ระบบ (somchai / Passw0rd!123)</li>
          <li><Link href="/home">/home</Link> — หน้าที่ต้อง login ก่อน</li>
          <li><Link href="/admin">/admin</Link> — หน้าที่ต้องเป็น role admin</li>
          <li><Link href="/reset-password">/reset-password</Link> — flow 3 ขั้น (สาธิต claim step)</li>
        </ul>
        <p className="muted">
          เปิด DevTools ค้างไว้: <b>Console</b> ดู CSP · <b>Application → Cookies</b> ดู flag ของ SESSION
        </p>
      </div>
    </main>
  );
}
