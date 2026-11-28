/**
 * libs/logger.ts — ระบบ log ของโปรเจคนี้  [Lab 8]
 * OWASP A09:2025 Security Logging and Alerting Failures
 *
 * กติกาการ log ของโปรเจคนี้
 *   1) 1 request = 1 บรรทัดสรุปผล (ไม่ใช่ 10 บรรทัดกระจัดกระจาย)
 *   2) msg ขึ้นต้นด้วยชื่อ event เสมอ: '<event>: <detail>'  → ใช้แยกไฟล์ by-type
 *   3) สำเร็จ = info · สำเร็จบางส่วน = warn · ล้มเหลว = error + failReason
 *   4) ห้าม log ความลับดิบ — redact ครอบไว้ที่ชั้น pino (ครอบทั้ง stdout และไฟล์แยก)
 */
import 'server-only';
import path from 'path';
import pino from 'pino';
import { createCategoryStream } from './logCategoryStream';

const isDev = process.env.NODE_ENV !== 'production';

const options: pino.LoggerOptions = {
  level: process.env.LOG_LEVEL || 'info',
  // ต้องเป็น isoTime → logCategoryStream ใช้ 10 ตัวแรกของ time เป็นชื่อไฟล์รายวัน
  timestamp: pino.stdTimeFunctions.isoTime,
  base: undefined, // ไม่ต้องมี pid/hostname รกบรรทัด
  formatters: { level: (label) => ({ level: label }) },
  /**
   * redact = ตาข่ายกันความลับหลุด log
   * `*.password` ครอบ object ชั้นเดียว, `*.*.password` ครอบสองชั้น (เช่น err.config.data.password)
   * ⚠️ redact ไม่ช่วยถ้าเอาความลับไปต่อสตริงใน msg เอง — อย่าทำ
   */
  redact: {
    paths: [
      // 'password', '*.password', '*.*.password',
      'confirmPassword', '*.confirmPassword',
      'otp', '*.otp', '*.*.otp',
      'token', '*.token', 'authorization', '*.authorization',
      'cookie', '*.cookie',
      'id_card', '*.id_card',
      'birthdate', '*.birthdate',
    ],
    censor: '[REDACTED]',
  },
};

export const logger = isDev
  ? pino({ ...options, transport: { target: 'pino-pretty', options: { colorize: true } } })
  : pino(
      options,
      pino.multistream([
        // ทาง 1: stdout → PM2 เก็บเป็น out.log / error.log (ของเดิมไม่เปลี่ยน)
        { stream: process.stdout },
        // ทาง 2: ไฟล์แยกตามประเภทเหตุการณ์ + รายวัน
        {
          stream: createCategoryStream({
            baseDir: path.join(process.env.LOG_DIR || './logs', 'by-type'),
            retainDays: Number(process.env.LOG_RETAIN_DAYS) || 14,
          }),
        },
      ]),
    );
