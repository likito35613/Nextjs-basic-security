#!/usr/bin/env node
/**
 * scripts/doctor.mjs — ให้ผู้เรียนรันก่อนวันอบรม
 * ตรวจว่าเครื่องพร้อมจริงไหม แล้วบอกวิธีแก้เป็นข้อ ๆ (ไม่ใช่แค่บอกว่าพัง)
 *
 * รันด้วย:  npm run doctor
 */
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';

const OK = '\x1b[32m✔\x1b[0m';
const NO = '\x1b[31m✘\x1b[0m';
const WARN = '\x1b[33m▲\x1b[0m';
let failed = 0;

function check(label, pass, hint = '') {
  console.log(`${pass ? OK : NO} ${label}`);
  if (!pass) {
    failed++;
    if (hint) console.log(`   → ${hint}`);
  }
}

console.log('\n  ตรวจความพร้อมของเครื่อง (Secure Next.js Workshop)\n' + '  '.padEnd(50, '─'));

// 1) Node
const [major, minor] = process.versions.node.split('.').map(Number);
check(
  `Node.js ${process.versions.node} (ต้อง ≥ 20.9)`,
  major > 20 || (major === 20 && minor >= 9),
  'ติดตั้ง Node 22 LTS จาก https://nodejs.org หรือ nvm install 22',
);

// 2) type stripping (ใช้รัน npm test)
check(
  'Node รองรับ --experimental-strip-types (สำหรับ npm test)',
  major > 22 || (major === 22 && minor >= 6),
  'อัปเดตเป็น Node 22.6 ขึ้นไป',
);

// 3) dependencies
check('ติดตั้ง dependencies แล้ว (node_modules)', existsSync('node_modules/next'), 'รัน: npm install');

// 4) .env.local
const hasEnv = existsSync('.env.local');
check('มีไฟล์ .env.local', hasEnv, 'macOS: cp .env.example .env.local · Windows: copy .env.example .env.local — แล้วเติมค่า JWT_SECRET');
if (hasEnv) {
  const env = readFileSync('.env.local', 'utf8');
  const secret = /^JWT_SECRET=(.*)$/m.exec(env)?.[1]?.trim() ?? '';
  check(
    `JWT_SECRET ยาวพอ (${secret.length} ตัวอักษร, ต้อง ≥ 32)`,
    secret.length >= 32,
    'สร้างใหม่: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
  );
}

// 5) port 3000
const port = await new Promise((resolve) => {
  const s = createServer();
  s.once('error', () => resolve(false));
  s.once('listening', () => s.close(() => resolve(true)));
  s.listen(3000, '127.0.0.1');
});
check('พอร์ต 3000 ว่าง', port, 'มีโปรแกรมอื่นใช้อยู่ — ปิดก่อน หรือรัน: npm run dev -- -p 3001');

// 6) gitleaks (ไม่บังคับ)
const { execSync } = await import('node:child_process');
try {
  const v = execSync('gitleaks version', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  console.log(`${OK} gitleaks ${v}`);
} catch {
  console.log(`${WARN} ยังไม่มี gitleaks (ใช้ใน Lab 1 — ไม่ติดตั้งก็เรียนต่อได้)`);
  console.log('   → macOS: brew install gitleaks · Windows: winget install Gitleaks.Gitleaks');
}

console.log('  '.padEnd(50, '─'));
if (failed === 0) {
  console.log('\n  พร้อมเรียนแล้ว 🎉  ลองรัน: npm run dev แล้วเปิด http://localhost:3000\n');
} else {
  console.log(`\n  มี ${failed} ข้อที่ต้องแก้ก่อน — ทำตามคำแนะนำด้านบนแล้วรัน npm run doctor ใหม่\n`);
  process.exitCode = 1;
}
