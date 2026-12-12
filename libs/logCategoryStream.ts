/**
 * libs/logCategoryStream.ts — เขียน log แยกไฟล์ตามประเภทเหตุการณ์  [Lab 7]
 *
 * ปัญหา: บน production log ทุกอย่างกองรวมใน out.log ก้อนเดียว ไล่หาเหตุการณ์เฉพาะประเภทยากมาก
 * วิธีแก้: ให้ pino เขียนออก 2 ทางพร้อมกัน (multistream) โดยไม่แตะของเดิม
 *
 *   stdout          ─→ PM2 เก็บเป็น out.log / error.log   (เหมือนเดิมทุกอย่าง)
 *   categoryStream  ─→ logs/by-type/<category>/<YYYY-MM-DD>.log
 *
 * ทำไมเขียนไฟล์เองด้วย fs ไม่ใช้ pino transport:
 *   pino transport รันเป็น worker thread + ต้องรู้ path ของไฟล์ target
 *   ซึ่งมักพังเมื่อ build ด้วย output:'standalone' (path ถูก bundle ย้ายที่)
 *   เขียนเองใน main process จบปัญหา แลกกับการที่ต้องจัดการ stream เอง
 */
import 'server-only';
import fs from 'fs';
import path from 'path';
import { resolveCategory } from './logCategory';

/** ตัดไฟล์เก่าเกิน retainDays ทิ้ง (retention ของ by-type ทำเอง คนละกลไกกับ pm2-logrotate) */
function pruneOldFiles(dir: string, retainDays: number): void {
  const cutoff = Date.now() - retainDays * 24 * 60 * 60 * 1000;
  try {
    for (const name of fs.readdirSync(dir)) {
      if (!/^\d{4}-\d{2}-\d{2}\.log$/.test(name)) continue;
      if (new Date(name.slice(0, 10)).getTime() < cutoff) {
        fs.unlinkSync(path.join(dir, name));
      }
    }
  } catch {
    /* prune ล้มเหลวไม่ใช่เรื่องคอขาดบาดตาย — ปล่อยผ่าน */
  }
}

export function createCategoryStream({
  baseDir,
  retainDays = 14,
}: {
  baseDir: string;
  retainDays?: number;
}) {
  const cache = new Map<string, fs.WriteStream>();

  return {
    write(chunk: string) {
      let record: { cat?: unknown; msg?: unknown; time?: unknown };
      try {
        record = JSON.parse(chunk);
      } catch {
        return; // ไม่ใช่ JSON → ไม่ใช่ log ของเรา ข้ามไป
      }

      const cat = resolveCategory(record);
      // ต้องตั้ง pino timestamp เป็น isoTime ไม่งั้น o.time เป็น epoch number แล้ว slice ไม่ได้
      const date = String(record.time ?? new Date().toISOString()).slice(0, 10);
      const key = `${cat}/${date}`;

      let ws = cache.get(key);
      if (!ws) {
        const dir = path.join(baseDir, cat);
        try {
          fs.mkdirSync(dir, { recursive: true });
          // ข้ามวันแล้ว → ปิด stream ของวันก่อนใน category เดียวกัน กัน fd รั่ว
          for (const [k, s] of cache) {
            if (k !== key && k.startsWith(`${cat}/`)) {
              s.end();
              cache.delete(k);
            }
          }
          pruneOldFiles(dir, retainDays);
          ws = fs.createWriteStream(path.join(dir, `${date}.log`), { flags: 'a' });
          cache.set(key, ws);
        } catch {
          return; // disk เต็ม / เขียนไม่ได้ → อย่าให้แอปพัง stdout ยังทำงานอยู่
        }
      }

      try {
        ws.write(chunk);
      } catch {
        /* กลืน error — log แยกไฟล์เป็นของเสริม ห้ามทำให้ request ล้ม */
      }
    },
  };
}
