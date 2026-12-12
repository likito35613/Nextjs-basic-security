/**
 * libs/logger.ts — ระบบ log ของโปรเจคนี้ (structured logging ด้วย pino)  [Lab 7]
 * OWASP A09:2025 Security Logging and Alerting Failures
 *
 * ── วิธีใช้ (ใน route / guard ฝั่ง server เท่านั้น) ─────────────────────────────
 *   import { logger } from '@/libs/logger';
 *   import { logCtx } from '@/libs/logCtx';
 *
 *   logger.info ({ ...logCtx(req, { username }) },                      'login: success');
 *   logger.error({ ...logCtx(req, { username }), failReason: 'xxx' },   'login: failed');
 *   logger.warn ({ ...logCtx(req) },                                    'security: csrf token mismatch');
 *     ↑ อาร์กิวเมนต์ 1 = object ข้อมูล (ค้นได้)            ↑ อาร์กิวเมนต์ 2 = '<ประเภท>: <รายละเอียด>'
 *
 * ── กติกา 4 ข้อ ──────────────────────────────────────────────────────────────
 *   1) 1 เหตุการณ์ = 1 บรรทัด
 *   2) msg ขึ้นต้นด้วยประเภทเหตุการณ์เสมอ '<event>: <detail>' → ใช้เป็นชื่อโฟลเดอร์ของไฟล์ log
 *   3) สำเร็จ = info · น่าสงสัย = warn · ล้มเหลว = error + failReason
 *   4) ห้าม log ความลับ — redact ข้างล่างเป็นแค่ตาข่ายกันพลาด
 *
 * ── log ไปไหน ────────────────────────────────────────────────────────────────
 *   ทาง 1: terminal (dev = สีอ่านง่ายด้วย pino-pretty · production = JSON ให้ PM2 เก็บ)
 *   ทาง 2: ไฟล์แยกตามประเภท  logs/by-type/<ประเภท>/<YYYY-MM-DD>.log  (ทั้ง dev และ production)
 */
import 'server-only';
import path from 'path';
import pino from 'pino';
import pretty from 'pino-pretty';
import { createCategoryStream } from './logCategoryStream';

const isDev = process.env.NODE_ENV !== 'production';

const options: pino.LoggerOptions = {
  level: process.env.LOG_LEVEL || 'info',
  // ต้องเป็น isoTime → logCategoryStream ใช้ 10 ตัวแรกของ time เป็นชื่อไฟล์รายวัน
  timestamp: pino.stdTimeFunctions.isoTime,
  base: undefined, // ไม่ต้องมี pid/hostname รกบรรทัด
  formatters: { level: (label) => ({ level: label }) },
  /**
   * redact = ตาข่ายกันความลับหลุดเข้า log — field ชื่อเหล่านี้จะถูกแทนด้วย [REDACTED]
   * `*.password` ครอบ object ชั้นเดียว · `*.*.password` ครอบสองชั้น
   * ⚠️ redact ไม่ช่วยถ้าเอาความลับไปต่อสตริงใน msg เอง — อย่าทำ
   */
  redact: {
    paths: [
      'password', '*.password', '*.*.password',
      'confirmPassword', '*.confirmPassword',
      'token', '*.token', 'authorization', '*.authorization',
      'cookie', '*.cookie',
      'id_card', '*.id_card',
      'birthdate', '*.birthdate',
    ],
    censor: '[REDACTED]',
  },
};

export const logger = pino(
  options,
  pino.multistream([
    // ทาง 1: terminal
    { stream: isDev ? pretty({ colorize: true, sync: true }) : process.stdout },
    // ทาง 2: ไฟล์แยกตามประเภทเหตุการณ์ + รายวัน
    {
      stream: createCategoryStream({
        baseDir: path.join(process.env.LOG_DIR || './logs', 'by-type'),
        retainDays: Number(process.env.LOG_RETAIN_DAYS) || 14,
      }),
    },
  ]),
);
