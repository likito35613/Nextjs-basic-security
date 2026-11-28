/**
 * tests/security.test.ts — เทสฟังก์ชันความปลอดภัยที่เป็น "pure function"
 * รันด้วย: npm test   (ใช้ test runner ที่มากับ Node ไม่ต้องลง jest/vitest)
 *
 * ★ ฟังก์ชันประเภทนี้ (escape, allowlist, encode) คือจุดที่คุ้มค่าที่จะเขียนเทสที่สุด
 *   เพราะพังเงียบ ๆ ได้ง่ายมาก และไม่มีทางรู้จนกว่าจะโดนเจาะ
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { safeInternalPath } from '../libs/safeRedirect.ts';
import { encodeCookieToken, decodeCookieToken } from '../libs/token.ts';
import { resolveCategory } from '../libs/logCategory.ts';
import { isSupportedLocale, resolveLocale } from '../libs/locale.ts';

describe('safeInternalPath (CWE-601 open redirect)', () => {
  test('ยอมรับ path ภายใน', () => {
    assert.equal(safeInternalPath('/admin'), '/admin');
  });

  test('ปฏิเสธ URL เต็มของเว็บอื่น', () => {
    assert.equal(safeInternalPath('https://evil.example/phish'), '/home');
  });

  test('ปฏิเสธ protocol-relative //evil.example', () => {
    assert.equal(safeInternalPath('//evil.example'), '/home');
  });

  test('ปฏิเสธ backslash ที่บางเบราว์เซอร์ตีความเป็น //', () => {
    assert.equal(safeInternalPath('/\\evil.example'), '/home');
  });

  test('ปฏิเสธ %2F%2F ที่ถูก encode มา', () => {
    assert.equal(safeInternalPath('/%2F%2Fevil.example'), '/home');
  });

  test('ไม่ส่งค่ามา → ไปหน้า default', () => {
    assert.equal(safeInternalPath(null), '/home');
  });
});

describe('cookie token encoding', () => {
  test('encode แล้ว decode กลับได้ค่าเดิม', () => {
    const jwe = 'eyJhbGciOiJkaXIi.abc-_.xyz';
    assert.equal(decodeCookieToken(encodeCookieToken(jwe)), jwe);
  });

  test('ผลลัพธ์เป็น hex ล้วน (ไม่มี - _ . ที่ WAF จับผิด)', () => {
    assert.match(encodeCookieToken('a-b_c.d'), /^[0-9a-f]+$/);
  });
});

describe('resolveCategory (แยกไฟล์ log ตาม event)', () => {
  test('ตัดจาก msg prefix ก่อน :', () => {
    assert.equal(resolveCategory({ msg: 'reset-password: success' }), 'reset-password');
  });

  test('ตัดจาก msg prefix ก่อน /', () => {
    assert.equal(resolveCategory({ msg: 'mfa/reset: failed' }), 'mfa');
  });

  test('field cat ชนะ msg', () => {
    assert.equal(resolveCategory({ cat: 'audit', msg: 'login: success' }), 'audit');
  });

  test('ค่าแปลก ๆ ตกไปที่ app ไม่พังและไม่หลุดออกนอกโฟลเดอร์', () => {
    assert.equal(resolveCategory({ msg: '../../etc/passwd' }), 'app');
    assert.equal(resolveCategory({}), 'app');
  });
});

describe('allowlist ของภาษา (CWE-22 path traversal)', () => {
  test('ยอมรับเฉพาะภาษาที่ระบบรองรับ', () => {
    assert.equal(isSupportedLocale('th'), true);
    assert.equal(isSupportedLocale('en'), true);
  });

  test('ปฏิเสธภาษาที่ไม่มีในระบบ', () => {
    assert.equal(isSupportedLocale('ja'), false);
    assert.equal(isSupportedLocale(''), false);
  });

  test('★ ปฏิเสธค่าที่พยายามออกนอกโฟลเดอร์ messages/', () => {
    // ค่าเหล่านี้มาจาก cookie ที่ผู้ใช้แก้เองได้
    // ถ้าหลุดไปต่อเป็น path ของ import() ได้ = อ่านไฟล์นอกโฟลเดอร์ได้
    assert.equal(isSupportedLocale('../../etc/passwd'), false);
    assert.equal(isSupportedLocale('../../../package'), false);
    assert.equal(isSupportedLocale('th/../../secret'), false);
  });

  test('ปฏิเสธค่าที่ไม่ใช่ข้อความ', () => {
    assert.equal(isSupportedLocale(null), false);
    assert.equal(isSupportedLocale(undefined), false);
    assert.equal(isSupportedLocale({ toString: () => 'th' }), false);
  });

  test('resolveLocale ตกกลับภาษาเริ่มต้นเสมอ ไม่เคยโยน error', () => {
    assert.equal(resolveLocale('en'), 'en');
    assert.equal(resolveLocale('../../etc/passwd'), 'th');
    assert.equal(resolveLocale(undefined), 'th');
  });
});
