import Link from 'next/link';

export default function Page() {
  return (
    <main>
      <h1>Secure Next.js Workshop — จุดเริ่มต้น</h1>
      <p className="muted">
        โปรเจคนี้ <b>ทำงานได้</b> แต่ <b>ยังไม่ปลอดภัย</b> — ตลอด 12 ชั่วโมงเราจะค่อย ๆ แก้ทีละชั้น
        จนกลายเป็นระบบที่ผ่าน production checklist ได้จริง
      </p>
      <div className="card" style={{ marginTop: 24 }}>
        <ul>
          <li><Link href="/login">/login</Link> — เข้าสู่ระบบ (somchai / Passw0rd!123)</li>
          <li><Link href="/home">/home</Link> — หน้าที่ควรต้อง login ก่อน (ตอนนี้ยังเข้าได้เลย!)</li>
        </ul>
      </div>
    </main>
  );
}
