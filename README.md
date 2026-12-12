# Nextjs-basic-security — โปรเจคประกอบการอบรม

**แนวทางพัฒนาระบบด้วย Next.js แบบ Full Stack รองรับพื้นฐาน Security และระบบ 2 ภาษา**

ระบบ login + กู้บัญชี ที่ทำให้ปลอดภัยทีละขั้นตามมาตรฐาน OWASP Top 10:2025
Next.js 16 (App Router) · TypeScript · zod · jose (JWE) · pino · next-intl

---

## เริ่มใช้งาน

```bash
git clone https://github.com/likito35613/Nextjs-basic-security.git
cd Nextjs-basic-security
npm install
```

คัดลอกไฟล์ตั้งค่า

| macOS / Linux / Git Bash | Windows (cmd หรือ PowerShell) |
|---|---|
| `cp .env.example .env.local` | `copy .env.example .env.local` |

สร้างกุญแจลับ แล้วเอาไปใส่หลัง `JWT_SECRET=` ในไฟล์ `.env.local`

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

ตรวจว่าเครื่องพร้อม แล้วเปิดเว็บ

```bash
npm run doctor
npm run dev
```

เปิด http://localhost:3000

**บัญชีทดสอบ** — `somchai` / `Passw0rd!123` (role user) · `admin` / `Admin!2345` (role admin)

---

## branch ในรีโปนี้ — ตามไม่ทันให้ checkout ไปจุดเริ่มของ Lab นั้น

| branch | สภาพของโค้ด | ใช้เมื่อไร |
|---|---|---|
| `main` (= `lab-0`) | ทำงานได้ แต่ยังไม่ปลอดภัยเลย | เริ่ม **Lab 0** |
| `lab-1` | Lab 0 เสร็จ — แยก secret ไว้ฝั่ง server | เริ่ม **Lab 1** |
| `lab-2` | Lab 1 เสร็จ — ตั้งค่าโปรเจค + กัน secret เข้า git | เริ่ม **Lab 2** |
| `lab-3` | Lab 2 เสร็จ — security headers | เริ่ม **Lab 3** |
| `lab-4` | Lab 3 เสร็จ — CSP nonce | เริ่ม **Lab 4** บ่ายวันที่ 1 |
| `lab-5` | Lab 4 เสร็จ — session cookie แบบ JWE | จบวันที่ 1 |
| `lab-5-files` | `lab-5` + ไฟล์สำเร็จรูปของ Lab 5 (apiHandler · apiResponse · withZod · schemas · หน้า login แบบ React Hook Form) | เริ่ม **Lab 5** เช้าวันที่ 2 |
| `lab-6` | Lab 5 เสร็จ + ไฟล์สำเร็จรูปของ Lab 6 (withAuth · withCSRF · withRateLimit · apiClient) | เริ่ม **Lab 6** |
| `lab-7` | Lab 6 เสร็จ + ไฟล์สำเร็จรูปของ Lab 7 (logger · logCategory · logCategoryStream) | เริ่ม **Lab 7** บ่ายวันที่ 2 |
| `lab-8` | Lab 7 เสร็จ + ไฟล์สำเร็จรูปของ Lab 8 (next-intl · messages · ปุ่มสลับภาษา) | เริ่ม **Lab 8** |
| `final` | ครบทุก Lab | ใช้ดูเฉลย |

ชื่อ branch `lab-N` = **"โค้ดที่พร้อมให้เริ่มทำ Lab N"** (Lab ก่อนหน้าทำเสร็จให้แล้ว)

**วิธีย้ายไปจุดเริ่มของ Lab** (งานที่ทำค้างไว้จะถูกเก็บไว้ ไม่หาย · เรียกคืนได้ด้วย `git stash pop`)

```bash
git stash -u
git checkout lab-2
```

> ★ ต้องมี `-u` — `git stash` เฉย ๆ ไม่เก็บไฟล์ที่**สร้างใหม่** (เช่น `libs/serverConfig.ts` ใน Lab 0)
> แล้ว checkout จะขึ้น *"untracked working tree files would be overwritten by checkout"*

**ขอแค่ไฟล์เดียวจากเฉลย**

```bash
git checkout final -- proxy.ts
```

---

## คำสั่งใน `package.json` ที่โปรเจคนี้เพิ่มเอง

โปรเจคที่สร้างด้วย `create-next-app` จะมีแค่ `dev` · `build` · `start` · `lint`
คำสั่งที่เหลือในตารางนี้ **ทีมผู้สอนเขียนเพิ่ม** — ถ้าคุณเริ่มโปรเจคใหม่เองจะไม่มี ต้องเพิ่มเอง

| คำสั่ง | ทำอะไร | ไฟล์ที่อยู่เบื้องหลัง |
|---|---|---|
| `npm run doctor` | ตรวจว่าเครื่องพร้อมเรียนไหม: Node · `node_modules` · `.env.local` · `JWT_SECRET` · พอร์ต 3000 · gitleaks | `scripts/doctor.mjs` |
| `npm run check:headers` | ยิงไปที่หน้าเว็บ แล้วตรวจ security header ทั้ง 6 ตัว | `scripts/check-headers.mjs` |
| `npm run typecheck` | ให้ TypeScript ตรวจทั้งโปรเจคโดยไม่ build | `tsc --noEmit` |
| `npm test` | เทสฟังก์ชันความปลอดภัย (มีตั้งแต่ `lab-8`) | `tests/*.test.ts` |
| `npm run verify` | typecheck + lint + test รวดเดียว (มีตั้งแต่ `lab-8`) | — |

**ถ้าอยากใช้ในโปรเจคของตัวเอง:** คัดลอกไฟล์ในโฟลเดอร์ `scripts/` ไป แล้วเพิ่มบรรทัดใน `"scripts"` ของ `package.json`

```json
"doctor": "node scripts/doctor.mjs",
"check:headers": "node scripts/check-headers.mjs"
```

ทั้งสองไฟล์เขียนด้วย Node ล้วน จึงทำงานเหมือนกันทั้ง Windows และ macOS

---

## pre-commit hook กัน secret หลุดเข้า git (ไม่บังคับ — ทำเองหลังเรียน)

ไฟล์ตั้งค่ามีให้แล้ว: `.gitleaks.toml` · `.githooks/pre-commit` — ขั้นตอนละเอียดอยู่ใน **ภาคผนวก ง** ของสไลด์วันที่ 1

ติดตั้ง [gitleaks](https://github.com/gitleaks/gitleaks) 8.19 ขึ้นไป

| macOS | Windows |
|---|---|
| `brew install gitleaks` | `winget install Gitleaks.Gitleaks` |

ไม่มี winget: ดาวน์โหลด `gitleaks_…_windows_x64.zip` (เครื่องชิป ARM ใช้ `windows_arm64.zip`) จาก
[หน้า Releases](https://github.com/gitleaks/gitleaks/releases) → แตกไฟล์ → วาง `gitleaks.exe` ในโฟลเดอร์ที่อยู่ใน PATH

เปิดใช้ hook (ครั้งเดียวต่อโฟลเดอร์ที่ clone มา)

```bash
git config core.hooksPath .githooks
```

---

## ผังไฟล์ (เมื่อทำครบทุก Lab)

```
proxy.ts                   ด่านแรก: security headers · CSP nonce · เด้งไปหน้า login · แจก CSRF token
app/layout.tsx             ★ force-dynamic (จำเป็นเมื่อใช้ CSP nonce — Lab 3)
app/api/…                  ทุก route ใช้ apiHandler chain หน้าตาเดียวกันหมด
libs/apiHandler.ts         ร้อย middleware เป็นลูกโซ่ + ตัวจับ error กลาง
libs/with*.ts              guard 4 ตัว: RateLimit → CSRF → Auth → Zod
libs/token.ts              JWE encrypt/decrypt (proxy.ts ก็เรียกได้)
libs/session.ts            ออก/อ่าน session cookie (server-only)
libs/logger.ts             pino + redact + แยกไฟล์ตาม event
libs/locale.ts             ★ allowlist ของภาษา — กันค่าจาก cookie หลุดไปต่อ path ของไฟล์
i18n/request.ts            บอก next-intl ว่าเอาภาษาและข้อความมาจากไหน
messages/th.json · en.json ข้อความ 2 ภาษา
examples/db/               ★ โค้ดต่อ SQL Server / MySQL อย่างปลอดภัย — สำหรับอ่าน ไม่ได้ build
scripts/                   doctor · check-headers
requests/*.http            ยิง API จาก VS Code (REST Client) — ไม่ต้องลง Postman
tests/security.test.ts     เทสฟังก์ชันความปลอดภัยที่เป็น pure function
```

> ⚠️ ค่าลับทุกตัวในรีโปนี้ (รหัสผ่านใน `libs/config.ts` ของ `main`, hash ใน `data/users.ts`)
> เป็นค่าสมมติที่ตั้งใจใส่ไว้เพื่อการสอน **ห้ามนำไปใช้จริง**
