/**
 * examples/db/mssql-safe.ts — ต่อ SQL Server อย่างปลอดภัย  [Lab 7]
 * OWASP A05:2025 Injection · CWE-89 SQL Injection
 * ตัวอย่างการต่อ SQL Server อย่างปลอดภัย  ── โค้ดสำหรับอ่าน ไม่ได้ถูก build ──
 *
 * ติดตั้งจริงเมื่อจะใช้:  npm i mssql tedious
 */
import sql from 'mssql';

/* ═══════════════════════════════════════════════════════════════════════════
   1) CONFIG — จุดที่พลาดกันบ่อยที่สุดคือ trustServerCertificate
   ═══════════════════════════════════════════════════════════════════════════ */
const config: sql.config = {
  server: process.env.DB_HOST!,       // ค่าทั้งหมดมาจาก env ห้าม hardcode (CWE-798)
  database: process.env.DB_NAME!,
  user: process.env.DB_USER!,
  password: process.env.DB_PASSWORD!,
  port: Number(process.env.DB_PORT) || 1433,
  options: {
    encrypt: true,

    // ★★★ บรรทัดที่ทำให้ระบบไทยหลายระบบโดน MITM มาแล้ว (CWE-295) ★★★
    // trustServerCertificate: true  = "เชื่อ cert อะไรก็ได้ที่ตอบมา"
    // ตั้งไว้ตอน dev ให้ผ่าน ๆ แล้วลืมเอาออก → prod ถูกดักกลางทางได้โดยไม่มีใครรู้
    // กฎ: ค่านี้ต้องผูกกับ NODE_ENV เสมอ ห้ามเขียน true ตายตัว
    trustServerCertificate: process.env.NODE_ENV !== 'production',
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30_000 },
};

/* ═══════════════════════════════════════════════════════════════════════════
   2) POOL — สร้างครั้งเดียวต่อ process แล้วใช้ซ้ำ
      สร้างใหม่ทุก request = connection รั่วจน DB ปฏิเสธการเชื่อมต่อ (DoS ตัวเอง)
   ═══════════════════════════════════════════════════════════════════════════ */
let poolPromise: Promise<sql.ConnectionPool> | null = null;

function getPool(): Promise<sql.ConnectionPool> {
  poolPromise ??= new sql.ConnectionPool(config).connect();
  return poolPromise;
}

/* ═══════════════════════════════════════════════════════════════════════════
   3) QUERY — parameterized เท่านั้น
   ═══════════════════════════════════════════════════════════════════════════ */

type UserRow = { username: string; email: string; role: string };

/** ✅ ถูกต้อง — ค่าถูกส่งแยกจากคำสั่ง SQL ผู้ใช้จะพิมพ์อะไรมาก็เป็นแค่ "ข้อความ" */
export async function findUserSafe(username: string): Promise<UserRow | null> {
  const pool = await getPool();
  const result = await pool
    .request()
    // ระบุชนิดและความยาวด้วย → ได้ validation ชั้นที่สองฟรี และ query plan ถูก cache ซ้ำได้
    .input('username', sql.NVarChar(32), username)
    .query<UserRow>(
      // ระบุคอลัมน์ที่ใช้จริง ไม่ SELECT * — คอลัมน์ใหม่ที่เพิ่มทีหลัง (เช่น id_card) จะได้ไม่หลุดออกไปเอง
      'SELECT username, email, role FROM dbo.users WHERE username = @username',
    );
  return result.recordset[0] ?? null;
}

/**
 * ❌ ผิด — ห้ามทำเด็ดขาด (CWE-89)
 *
 * export async function findUserUnsafe(username: string) {
 *   const pool = await getPool();
 *   return pool.request().query(
 *     `SELECT * FROM dbo.users WHERE username = '${username}'`
 *   );
 * }
 *
 * ส่ง username = `' OR '1'='1' --`  →  คำสั่งกลายเป็น
 *   SELECT * FROM dbo.users WHERE username = '' OR '1'='1' --'
 * ได้ผู้ใช้ทั้งตาราง · ส่ง `'; DROP TABLE users; --` → ตารางหาย
 *
 * ⚠️ "escape เอาเองด้วย replace(/'/g, \"''\")" ไม่ใช่คำตอบ —
 *    unicode homoglyph, encoding ของ collation, และ multibyte character หลุดได้หมด
 *    ใช้ parameter เท่านั้น
 */

/** stored procedure ก็ใช้ .input() แบบเดียวกัน */
export async function resetPasswordSafe(username: string, passwordHash: string): Promise<number> {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('username', sql.NVarChar(32), username)
    .input('passwordHash', sql.NVarChar(72), passwordHash)
    .execute('dbo.sp_reset_password');
  return result.rowsAffected[0] ?? 0;
}

/**
 * 📌 เรื่องสิทธิ์ของ DB user (least privilege — คนมักลืม)
 *    บัญชีที่แอปใช้ต่อ DB ควรมีสิทธิ์เท่าที่จำเป็นจริง ๆ
 *    ห้ามใช้ `sa` หรือ db_owner — SQL injection ที่หลุดผ่านมาจะกลายเป็น
 *    "อ่านตารางเดียว" แทนที่จะเป็น "ยึดทั้งเซิร์ฟเวอร์"
 *
 *    GRANT SELECT, UPDATE ON dbo.users TO [app_user];
 *    GRANT EXECUTE ON dbo.sp_reset_password TO [app_user];
 */
