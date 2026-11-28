/**
 * examples/db/mysql-safe.ts — ต่อ MySQL / MariaDB อย่างปลอดภัย  [Lab 7]
 * OWASP A05:2025 Injection · CWE-89 SQL Injection
 * ตัวอย่างการต่อ MySQL / MariaDB อย่างปลอดภัย  ── โค้ดสำหรับอ่าน ไม่ได้ถูก build ──
 *
 * ติดตั้งจริงเมื่อจะใช้:  npm i mysql2
 */
import mysql, { type RowDataPacket, type ResultSetHeader } from 'mysql2/promise';
import fs from 'fs';

/* ═══════════════════════════════════════════════════════════════════════════
   1) POOL + TLS
   ═══════════════════════════════════════════════════════════════════════════ */
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,

  ssl:
    process.env.NODE_ENV === 'production'
      ? {
          // ★ rejectUnauthorized: false = ปิดการตรวจ cert = เปิดประตูให้ MITM (CWE-295)
          //   ต้องเป็น true บน production เสมอ
          rejectUnauthorized: true,
          ca: fs.readFileSync(process.env.DB_CA_PATH!, 'utf8'),
        }
      : undefined,

  // ★ ต้องเป็น false (ค่า default ก็คือ false อยู่แล้ว — อย่าไปเปิด)
  //   เปิดเมื่อไหร่ = ยิงหลายคำสั่งคั่นด้วย ; ได้ในครั้งเดียว
  //   SQL injection ที่ปกติได้แค่ "อ่านข้อมูล" จะกลายเป็น "DROP TABLE" ทันที
  multipleStatements: false,
});

/* ═══════════════════════════════════════════════════════════════════════════
   2) QUERY — placeholder ? เท่านั้น
   ═══════════════════════════════════════════════════════════════════════════ */

type UserRow = RowDataPacket & { username: string; email: string; role: string };

/** ✅ ถูกต้อง — `?` ผูกค่าให้ที่ฝั่ง driver */
export async function findUserSafe(username: string): Promise<UserRow | null> {
  const [rows] = await pool.execute<UserRow[]>(
    'SELECT username, email, role FROM users WHERE username = ? LIMIT 1',
    [username],
  );
  return rows[0] ?? null;
}

/**
 * ⚠️ ความต่างที่ต้องรู้: `pool.execute()` กับ `pool.query()`
 *    execute() → prepared statement จริง ค่าไม่ปนกับคำสั่ง (ปลอดภัยกว่า ใช้ตัวนี้)
 *    query()   → escape แล้วต่อสตริงให้ (ปลอดภัยถ้าใช้ ? แต่พลาดง่ายกว่า)
 *    กฎของโปรเจค: ใช้ execute() เสมอ
 */

/** ✅ หลายเงื่อนไข ก็ยังเป็น ? เรียงตามลำดับ */
export async function updatePasswordSafe(username: string, hash: string): Promise<number> {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE username = ?',
    [hash, username],
  );
  return result.affectedRows;
}

/**
 * ⚠️ กรณีที่ ? ใช้ไม่ได้: **ชื่อคอลัมน์ / ทิศทางการเรียง**
 *    placeholder ผูกได้เฉพาะ "ค่า" ไม่ใช่ "ชื่อสิ่งของใน SQL"
 *    ห้ามเอาค่าจาก client มาต่อตรง ๆ เด็ดขาด — ให้ใช้ allowlist
 */
const SORTABLE_COLUMNS = { username: 'username', email: 'email', created: 'created_at' } as const;

export async function listUsersSorted(
  sortKey: string,
  direction: string,
): Promise<UserRow[]> {
  // แปลง "ค่าที่ผู้ใช้ส่งมา" → "ค่าคงที่ในโค้ดเรา" ถ้าแปลงไม่ได้ก็ใช้ค่า default
  const column = SORTABLE_COLUMNS[sortKey as keyof typeof SORTABLE_COLUMNS] ?? 'username';
  const order = direction.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  // ตรงนี้ต่อสตริงได้ เพราะ column/order เป็นค่าที่ "เราเลือกเอง" ไม่ใช่ค่าที่ client ส่งมา
  return (await pool.execute<UserRow[]>(
    `SELECT username, email, role FROM users ORDER BY ${column} ${order} LIMIT 100`,
  ))[0];
}

/**
 * ❌ ผิด — ห้ามทำ
 *   `SELECT * FROM users ORDER BY ${req.query.sort}`
 *   ส่ง sort = `(CASE WHEN (SELECT SUBSTRING(password_hash,1,1) FROM users LIMIT 1)='$' THEN username ELSE email END)`
 *   → ผู้โจมตีอ่านรหัสผ่านทีละตัวอักษรจากลำดับผลลัพธ์ได้ (blind SQL injection)
 */
