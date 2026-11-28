'use client';

import { useRouter } from 'next/navigation';
import { apiFetch } from '@/libs/apiClient';

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="ghost"
      style={{ marginTop: 0 }}
      onClick={async () => {
        // POST → apiFetch แนบ x-csrf-token ให้เอง (ลองลบ header ออกดูจะได้ 403)
        await apiFetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
        router.refresh();
      }}
    >
      ออกจากระบบ
    </button>
  );
}
