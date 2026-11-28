'use client';

/**
 * app/login/page.tsx — ตัวอย่าง frontend ที่ทำถูกต้อง  [Lab 10]
 *
 * ทำ:
 *   ✓ validate ด้วย zod + react-hook-form โดยใช้ schema **ตัวเดียวกับ server**
 *   ✓ ยิงผ่าน apiFetch ที่แนบ x-csrf-token ให้อัตโนมัติ
 *   ✓ session อยู่ใน httpOnly cookie — โค้ดหน้านี้แตะ token ไม่ได้เลย (นั่นคือเรื่องดี)
 * อย่าทำ:
 *   ✗ เก็บ token/รหัสผ่าน/PII ลง localStorage
 *   ✗ dangerouslySetInnerHTML กับข้อความ error ที่มาจาก server
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { loginSchema, type LoginInput } from '@/libs/schemas';
import { apiFetch } from '@/libs/apiClient';

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setServerError('');
    const result = await apiFetch<{ username: string; returnTo: string }>('/api/auth/login', {
      json: values,
    });

    if (!result.ok) {
      setServerError(result.error.message);
      return;
    }
    // ปลายทางมาจาก server ที่กรองผ่าน safeInternalPath แล้ว (กัน open redirect)
    router.push(result.data.returnTo);
    router.refresh();
  }

  return (
    <main>
      <h1>เข้าสู่ระบบ</h1>
      <p className="muted">ทดลองด้วย <code>somchai / Passw0rd!123</code> หรือ <code>admin / Admin!2345</code></p>

      <form className="card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label htmlFor="username">ชื่อผู้ใช้</label>
        <input id="username" autoComplete="username" {...register('username')} />
        {errors.username && <p className="error">{errors.username.message}</p>}

        <label htmlFor="password">รหัสผ่าน</label>
        <input id="password" type="password" autoComplete="current-password" {...register('password')} />
        {errors.password && <p className="error">{errors.password.message}</p>}

        {serverError && <p className="error" style={{ marginTop: 16 }}>{serverError}</p>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'กำลังตรวจสอบ…' : 'เข้าสู่ระบบ'}
        </button>
      </form>

      <p className="muted" style={{ marginTop: 16 }}>
        <Link href="/reset-password">ลืมรหัสผ่าน?</Link>
      </p>
    </main>
  );
}
