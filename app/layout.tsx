import type { Metadata } from 'next';
import './globals.css';

/* TODO (Lab 3): ตรงนี้ขาดอะไรบางอย่างที่จำเป็นเมื่อใช้ CSP แบบ nonce */

export const metadata: Metadata = {
  title: 'Secure Next.js Workshop',
  description: 'จุดเริ่มต้นของ workshop — ยังไม่ปลอดภัย',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
