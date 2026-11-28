'use client';

/**
 * app/components/LocaleSwitcher.tsx — ปุ่มสลับภาษา  [Lab 10]
 *
 * ★ สังเกต 3 อย่าง
 *   1) ไม่มี inline `onclick` ในหน้า HTML — เป็น client component ที่โหลดจากไฟล์
 *      → ผ่าน CSP ที่เราตั้งไว้ตั้งแต่วันแรกได้โดยไม่ต้องผ่อนอะไรเลย
 *   2) ยิงผ่าน `apiFetch` ที่แนบ x-csrf-token ให้เอง — ไม่มีทางลืม
 *   3) `router.refresh()` ทำให้ Server Component ทั้งหน้า render ใหม่ด้วยภาษาใหม่
 *      โดยไม่ต้องโหลดหน้าใหม่ทั้งหน้า
 */
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALES, LOCALE_LABELS, type Locale } from '@/libs/locale';
import { apiFetch } from '@/libs/apiClient';

export default function LocaleSwitcher() {
  const current = useLocale() as Locale;
  const t = useTranslations('common');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  async function change(locale: Locale) {
    if (locale === current) return;
    setError('');

    const result = await apiFetch<{ locale: Locale }>('/api/locale', { json: { locale } });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    // cookie เปลี่ยนแล้ว — สั่งให้ฝั่ง server render ใหม่ด้วยภาษาใหม่
    startTransition(() => router.refresh());
  }

  return (
    <div className="row" style={{ gap: 8 }}>
      <span className="muted">{t('language')}:</span>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          className={locale === current ? '' : 'ghost'}
          style={{ marginTop: 0, padding: '6px 14px', fontSize: '.9rem' }}
          disabled={pending || locale === current}
          onClick={() => change(locale)}
        >
          {LOCALE_LABELS[locale]}
        </button>
      ))}
      {error && <span className="error">{error}</span>}
    </div>
  );
}
