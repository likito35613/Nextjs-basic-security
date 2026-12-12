/**
 * POST /api/auth/login — หลัง Lab 5: ใช้โครง apiHandler
 *
 * ★ ทุก endpoint จะหน้าตาแบบนี้: apiHandler( guard…, handler )
 *   ตอนนี้มี guard ตัวเดียวคือ withZod — Lab 6 จะเพิ่ม withRateLimit · withCSRF ไว้ข้างหน้า
 */
import { apiHandler } from '@/libs/apiHandler';
import { apiError, apiSuccess } from '@/libs/apiResponse';
import { withZod } from '@/libs/withZod';
import { loginSchema, type LoginInput } from '@/libs/schemas';
import { verifyPassword } from '@/data/users';
import { setSessionCookie } from '@/libs/session';

export const POST = apiHandler(
  withZod(loginSchema),                       // ข้อมูลผิดรูป → 422 ไม่ถึง handler เลย
  async (_req, _ctx, shared) => {
    const { username, password } = shared.body as LoginInput;   // ผ่าน withZod แล้ว — ปลอดภัยและมี type

    const user = await verifyPassword(username, password);
    if (!user) {
      // TODO (Lab 8): บันทึก log ตรงนี้
      // business error → HTTP 200 + ok:false · ข้อความเดียวกันทั้ง "ไม่มีผู้ใช้" และ "รหัสผ่านผิด"
      return apiError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', { code: 4001 });
    }

    const res = apiSuccess({ username: user.username, role: user.role });
    await setSessionCookie(res, {
      username: user.username,
      role: user.role,
      step: 'authenticated',
      src: 'password-login',
    });
    return res;
  },
);
