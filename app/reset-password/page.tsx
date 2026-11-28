'use client';

/**
 * app/reset-password/page.tsx — flow 3 ขั้น (สาธิต claim `step`)
 *
 * ★ สังเกตให้ดี: หน้านี้ **ไม่เคยส่ง username ไปในขั้นที่ 2 และ 3 เลย**
 *   เพราะ username ถูกผูกไว้ใน token ตั้งแต่ขั้นที่ 1 แล้ว
 *   ถ้ารับ username จาก body ในขั้นที่ 3 = ใครก็ตั้งรหัสผ่านให้คนอื่นได้
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  requestOtpSchema, verifyOtpSchema, setPasswordSchema,
  type RequestOtpInput, type VerifyOtpInput, type SetPasswordInput,
} from '@/libs/schemas';
import { apiFetch } from '@/libs/apiClient';

type Stage = 'request' | 'verify' | 'set' | 'done';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>('request');
  const [serverError, setServerError] = useState('');

  return (
    <main>
      <h1>ตั้งรหัสผ่านใหม่</h1>
      <p className="muted">
        ขั้นที่ {stage === 'done' ? 3 : stage === 'request' ? 1 : stage === 'verify' ? 2 : 3} จาก 3 ·
        แต่ละขั้นได้ token คนละใบที่ทำได้เฉพาะงานของขั้นนั้น
      </p>

      <div className="card">
        {stage === 'request' && (
          <RequestOtpForm onDone={() => { setServerError(''); setStage('verify'); }} onError={setServerError} />
        )}
        {stage === 'verify' && (
          <VerifyOtpForm onDone={() => { setServerError(''); setStage('set'); }} onError={setServerError} />
        )}
        {stage === 'set' && (
          <SetPasswordForm onDone={() => { setServerError(''); setStage('done'); }} onError={setServerError} />
        )}
        {stage === 'done' && (
          <>
            <p className="ok">ตั้งรหัสผ่านใหม่เรียบร้อย — session ถูกล้างแล้ว กรุณาเข้าสู่ระบบใหม่</p>
            <button onClick={() => router.push('/login')}>ไปหน้าเข้าสู่ระบบ</button>
          </>
        )}
        {serverError && <p className="error" style={{ marginTop: 16 }}>{serverError}</p>}
      </div>

      <p className="muted" style={{ marginTop: 16 }}>
        OTP จะถูกพิมพ์ในเทอร์มินัลที่รัน <code>npm run dev</code> (โหมดสาธิตเท่านั้น)
      </p>
    </main>
  );
}

function RequestOtpForm({ onDone, onError }: { onDone: () => void; onError: (m: string) => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<RequestOtpInput>({ resolver: zodResolver(requestOtpSchema) });

  return (
    <form onSubmit={handleSubmit(async (v) => {
      const r = await apiFetch('/api/auth/reset-password/request-otp', { json: v });
      if (r.ok) onDone();
      else onError(r.error.message);
    })} noValidate>
      <label htmlFor="username">ชื่อผู้ใช้</label>
      <input id="username" {...register('username')} />
      {errors.username && <p className="error">{errors.username.message}</p>}
      <button type="submit" disabled={isSubmitting}>ขอรหัส OTP</button>
    </form>
  );
}

function VerifyOtpForm({ onDone, onError }: { onDone: () => void; onError: (m: string) => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<VerifyOtpInput>({ resolver: zodResolver(verifyOtpSchema) });

  return (
    <form onSubmit={handleSubmit(async (v) => {
      const r = await apiFetch('/api/auth/reset-password/verify-otp', { json: v });
      if (r.ok) onDone();
      else onError(r.error.message);
    })} noValidate>
      <label htmlFor="otp">รหัส OTP (6 หลัก)</label>
      <input id="otp" inputMode="numeric" maxLength={6} {...register('otp')} />
      {errors.otp && <p className="error">{errors.otp.message}</p>}
      <button type="submit" disabled={isSubmitting}>ยืนยัน OTP</button>
    </form>
  );
}

function SetPasswordForm({ onDone, onError }: { onDone: () => void; onError: (m: string) => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<SetPasswordInput>({ resolver: zodResolver(setPasswordSchema) });

  return (
    <form onSubmit={handleSubmit(async (v) => {
      const r = await apiFetch('/api/auth/reset-password/set-password', { json: v });
      if (r.ok) onDone();
      else onError(r.error.message);
    })} noValidate>
      <label htmlFor="password">รหัสผ่านใหม่</label>
      <input id="password" type="password" autoComplete="new-password" {...register('password')} />
      {errors.password && <p className="error">{errors.password.message}</p>}

      <label htmlFor="confirmPassword">ยืนยันรหัสผ่านใหม่</label>
      <input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
      {errors.confirmPassword && <p className="error">{errors.confirmPassword.message}</p>}

      <button type="submit" disabled={isSubmitting}>บันทึกรหัสผ่านใหม่</button>
    </form>
  );
}
