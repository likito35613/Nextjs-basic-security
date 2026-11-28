/**
 * libs/serverConfig.ts — เฉลย Lab 0
 *
 * 'server-only' คือ "guard" ที่ทำให้ build **พังทันที** ถ้ามีใครเผลอ import ไฟล์นี้
 * จาก Client Component — ดีกว่าปล่อยให้ผ่านแล้วไปรู้ตัวตอน secret หลุดขึ้น production
 *
 * ★ บทเรียนจาก Lab 0: ที่ DB_PASSWORD ไม่โผล่ในบันเดิลตอนแรก ไม่ใช่เพราะปลอดภัย
 *   แต่เพราะยังไม่มีใคร import ไปใช้ (tree-shaking) — วันที่มีคน import คือวันที่มันหลุด
 *   tree-shaking ไม่ใช่กำแพงความปลอดภัย
 */
import 'server-only';

export const API_SECRET_KEY = process.env.API_SECRET_KEY ?? '';
export const DB_PASSWORD = process.env.DB_PASSWORD ?? '';
