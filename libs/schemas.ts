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

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** ภาษาที่ผู้ใช้เลือก — z.enum = รับเฉพาะค่าในรายการ (allowlist)  [Lab 8] */
export const localeSchema = z.object({
  locale: z.enum(LOCALES),
});
export type LocaleInput = z.infer<typeof localeSchema>;
