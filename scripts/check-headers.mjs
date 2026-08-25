#!/usr/bin/env node
/**
 * scripts/check-headers.mjs — ตรวจ security headers  [Lab 2]
 *
 * เขียนด้วย Node เพื่อให้ทำงาน "เหมือนกันเป๊ะ" ทั้ง Windows และ macOS
 * (เวอร์ชัน .sh ต้องใช้ Git Bash ซึ่งบางเครื่องไม่มีใน PATH)
 *
 * ใช้:  npm run check:headers
 *       node scripts/check-headers.mjs http://localhost:3000/home
 */
const URL_TO_CHECK = process.argv[2] || 'http://localhost:3000/login';

const G = '\x1b[32m', R = '\x1b[31m', Y = '\x1b[33m', X = '\x1b[0m';
let pass = 0, fail = 0;

const ok   = (n, v) => { console.log(`  ${G}✔${X} ${n.padEnd(30)} ${v}`); pass++; };
const bad  = (n, v) => { console.log(`  ${R}✘${X} ${n.padEnd(30)} ${v}`); fail++; };
const warn = (n, v) => { console.log(`  ${Y}▲${X} ${n.padEnd(30)} ${v}`); };

console.log(`\n  ตรวจ security headers ของ ${URL_TO_CHECK}`);
console.log('  ' + '─'.repeat(64));

let res;
try {
  // redirect: 'manual' → ถ้า /login เด้งไปที่อื่น เราอยากเห็น header ของ response แรก
  res = await fetch(URL_TO_CHECK, { redirect: 'manual' });
} catch (err) {
  console.log(`\n  เชื่อมต่อไม่ได้: ${err.message}`);
  console.log('  เปิด npm run dev (หรือ npm start) ค้างไว้หรือยัง?\n');
  process.exit(1);
}

const h = (name) => res.headers.get(name);

/** ต้องมี และต้องมีคำว่า expect อยู่ในค่า */
function want(name, expect) {
  const value = h(name);
  if (!value) return bad(name, 'ไม่พบ header นี้');
  if (expect && !value.toLowerCase().includes(expect.toLowerCase())) {
    return bad(name, `${value}\n     ↑ คาดว่าจะมีคำว่า "${expect}"`);
  }
  ok(name, value);
}

want('X-Frame-Options', 'DENY');
want('X-Content-Type-Options', 'nosniff');
want('Referrer-Policy', 'strict-origin');
want('Permissions-Policy', 'camera=()');
want('Content-Security-Policy', "default-src 'self'");

// HSTS ใส่เฉพาะ production — ไม่มีตอน dev ถือว่าถูกต้อง
if (h('Strict-Transport-Security')) {
  want('Strict-Transport-Security', 'max-age=');
} else {
  warn('Strict-Transport-Security', 'ไม่มี (ถูกต้องถ้าเป็นโหมด dev — HSTS ใส่เฉพาะ production)');
}

console.log('  ' + '─'.repeat(64));

// header ที่ "ต้องไม่มี"
if (h('X-Powered-By')) {
  bad('X-Powered-By', `${h('X-Powered-By')}  ← ต้องตั้ง poweredByHeader:false ใน next.config.ts`);
} else {
  ok('X-Powered-By', 'ไม่ถูกส่งออกมา (ถูกต้อง)');
}

// script-src บน production ต้องไม่มี unsafe-*
const csp = h('Content-Security-Policy') ?? '';
const scriptSrc = /script-src[^;]*/.exec(csp)?.[0] ?? '(ไม่มี script-src)';
if (/unsafe-inline|unsafe-eval/.test(scriptSrc)) {
  warn('script-src', scriptSrc);
  console.log('     ↑ ถูกต้องถ้าเป็นโหมด dev (Turbopack ต้องใช้ eval)');
  console.log('       แต่ถ้านี่คือ production build = ยังไม่ผ่าน ต้องเหลือแค่ nonce + strict-dynamic');
} else {
  ok('script-src', scriptSrc);
}

console.log('  ' + '─'.repeat(64));
console.log(`  ผ่าน ${pass} ข้อ · ต้องแก้ ${fail} ข้อ\n`);
process.exit(fail === 0 ? 0 : 1);
