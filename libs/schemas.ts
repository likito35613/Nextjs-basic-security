/**
 * libs/schemas.ts — schema กลาง ใช้ร่วมกันทั้ง server (withZod) และ client (react-hook-form)
 * เขียนที่เดียว ใช้สองฝั่ง → กฎไม่มีทางเพี้ยนจากกัน
 * ⚠️ แต่ client validation เป็นแค่ UX — **server ต้อง validate ซ้ำเสมอ** (client แก้ได้)
 */
import { z } from 'zod';
import { LOCALES } from './locale';

/** username: จำกัดชุดตัวอักษรให้แคบที่สุดเท่าที่ใช้งานจริง = ลดพื้นที่โจมตี injection */
export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'ชื่อผู้ใช้ต้องยาวอย่างน้อย 3 ตัวอักษร')
  .max(32, 'ชื่อผู้ใช้ยาวเกิน 32 ตัวอักษร')
  .regex(/^[a-zA-Z0-9._-]+$/, 'ใช้ได้เฉพาะ a-z A-Z 0-9 . _ - เท่านั้น');

export const passwordSchema = z
  .string()
  .min(10, 'รหัสผ่านต้องยาวอย่างน้อย 10 ตัวอักษร')
  .max(128, 'รหัสผ่านยาวเกินไป')
  .regex(/[a-z]/, 'ต้องมีตัวพิมพ์เล็กอย่างน้อย 1 ตัว')
  .regex(/[A-Z]/, 'ต้องมีตัวพิมพ์ใหญ่อย่างน้อย 1 ตัว')
  .regex(/[0-9]/, 'ต้องมีตัวเลขอย่างน้อย 1 ตัว');

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const requestOtpSchema = z.object({ username: usernameSchema });
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'OTP ต้องเป็นตัวเลข 6 หลัก'),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const setPasswordSchema = z
  .object({ username: z.string(), password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน',
    path: ['confirmPassword'],
  });
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;

/**
 * ★ allowlist ของภาษา ในรูปของ schema  [Lab 10]
 *
 * `z.enum` รับได้เฉพาะค่าที่อยู่ในรายการเท่านั้น — ค่าอื่นถูกปฏิเสธตั้งแต่ guard ด่านที่ 4
 * เป็นการป้องกันชั้นที่สอง ซ้อนกับ `resolveLocale()` ที่ i18n/request.ts
 * (ชั้นเดียวก็พอ แต่สองชั้นแปลว่าลืมชั้นใดชั้นหนึ่งแล้วยังไม่พัง)
 */
export const localeSchema = z.object({
  locale: z.enum(LOCALES),
});
export type LocaleInput = z.infer<typeof localeSchema>;
