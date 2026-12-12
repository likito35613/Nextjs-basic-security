'use client';

/**
 * app/login/page.tsx — ฟอร์ม login ด้วย React Hook Form + Zod  [Lab 5]
 *
 * ① useForm + zodResolver(loginSchema) — ตรวจข้อมูลบนเบราว์เซอร์ ด้วย schema ตัวเดียวกับที่ server ใช้ใน withZod
 * ② register('ชื่อช่อง')               — ผูกช่องกรอกเข้ากับฟอร์ม (ไม่ต้องมี useState ทีละช่อง)
 * ③ handleSubmit(onSubmit)            — ตรวจผ่านก่อน ถึงจะเรียก onSubmit (ไม่ผ่าน = ไม่ส่งไป server เลย)
 * ④ อ่านผลจาก server
 *      422 → ข้อมูลผิดรูป: เอารายการ field ที่ผิดมาแสดงใต้ช่อง (setError)
 *      ok:false → business error เช่นรหัสผ่านผิด: แสดงข้อความรวมใต้ฟอร์ม
 *
 * ★ การตรวจบนเบราว์เซอร์เป็นแค่ UX (ผู้ใช้รู้ทันทีว่ากรอกผิด) — ผู้โจมตีข้ามได้เสมอ
 *   server จึงต้องตรวจซ้ำด้วย withZod ทุกครั้ง
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import LocaleSwitcher from '@/app/components/LocaleSwitcher';
import { APP_NAME } from '@/libs/appConfig';
import { loginSchema, type LoginInput } from '@/libs/schemas';
import { apiFetch } from '@/libs/apiClient';

/** หน้าตาของรายการ field ที่ผิด ที่ withZod ส่งกลับมาใน error.detail */
type FieldIssue = { field: string; message: string };

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations('login');                   // อ่านข้อความจากหมวด "login" ใน messages/<ภาษา>.json
  const [serverError, setServerError] = useState('');

  // ① สร้างฟอร์ม — ได้เครื่องมือมา 4 ตัว
  const {
    register,                                // ② ผูกช่องกรอก
    handleSubmit,                            // ③ ตรวจก่อนส่ง
    setError,                                // ④ ใส่ข้อความผิดจาก server ลงใต้ช่อง
    formState: { errors, isSubmitting },     // ข้อความผิดของแต่ละช่อง · กำลังส่งอยู่ไหม
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),      // ★ Lab 5 ขั้นทดสอบ: comment บรรทัดนี้ เพื่อดูว่า server ตรวจซ้ำจริง
  });

  async function onSubmit(values: LoginInput) {
    setServerError('');
    const result = await apiFetch<{ username: string; role: string }>('/api/auth/login', { json: values });

    if (result.ok) {
      router.push('/home');
      router.refresh();
      return;
    }

    // ④-ก 422 = ข้อมูลผิดรูป → แสดงใต้ช่องที่ผิด (ข้อความจาก server ขึ้นต้นด้วย "(server)")
    if (result.error.code === 422 && Array.isArray(result.error.detail)) {
      for (const issue of result.error.detail as FieldIssue[]) {
        if (issue.field === 'username' || issue.field === 'password') {
          setError(issue.field, { message: `(server) ${issue.message}` });
        }
      }
      return;
    }

    // ④-ข business error เช่นรหัสผ่านผิด → ข้อความรวม
    setServerError(result.error.message);
  }

  return (
    <main>
      <LocaleSwitcher />
      <h1>{t('title')} — {APP_NAME}</h1>
      <p className="muted">{t('hint')}</p>

      {/* noValidate = ปิดการตรวจของเบราว์เซอร์เอง ให้ zod เป็นคนตรวจคนเดียว */}
      <form className="card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label htmlFor="username">{t('username')}</label>
        <input id="username" autoComplete="username" {...register('username')} />
        {errors.username && <p className="error">{errors.username.message}</p>}

        <label htmlFor="password">{t('password')}</label>
        <input id="password" type="password" autoComplete="current-password" {...register('password')} />
        {errors.password && <p className="error">{errors.password.message}</p>}

        {serverError && <p className="error">{serverError}</p>}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('submitting') : t('submit')}
        </button>
      </form>
    </main>
  );
}
