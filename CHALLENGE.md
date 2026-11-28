# 🔍 Capstone: Security Audit Challenge

branch นี้คือระบบเดียวกับ `final` — แต่มีคนแอบใส่ **ช่องโหว่ไว้ 9 จุด**

## กติกา

1. จับกลุ่ม 2-3 คน · เวลา 25 นาที
2. หาให้เจอว่าช่องโหว่อยู่ตรงไหน **พร้อมบอกว่าถ้าไม่แก้จะเกิดอะไรขึ้นจริง ๆ**
3. แก้ให้ครบ แล้วพิสูจน์ว่าแก้ได้จริง
4. กลุ่มไหนหาครบก่อนชนะ 🏆

## เครื่องมือที่ควรใช้

```bash
npm run build && npm start        # ต้องดูโหมด production เท่านั้น CSP ถึงจะเป็นของจริง
npm run check:headers             # ตรวจ header 6 ตัว + script-src
curl -i http://localhost:3000/login
```

- **DevTools → Application → Cookies** — ดู flag ของ `SESSION`
- **DevTools → Console** — ดู CSP error
- `requests/*.http` — ยิง API ทดสอบแต่ละเคส
- `logs/by-type/` — เปิดดูว่ามีอะไรที่ไม่ควรอยู่ในนั้น

## ใบ้ (เปิดดูเมื่อจนมุมจริง ๆ)

<details>
<summary>ช่องโหว่กระจายอยู่ในไฟล์เหล่านี้</summary>

- `next.config.ts` — 1 จุด
- `proxy.ts` — 1 จุด
- `libs/session.ts` — 1 จุด
- `libs/logger.ts` — 1 จุด
- `libs/schemas.ts` + `app/api/auth/reset-password/set-password/route.ts` — 2 จุด
- `app/api/auth/reset-password/verify-otp/route.ts` — 1 จุด
- `app/api/auth/login/route.ts` — 2 จุด
- `i18n/request.ts` — 1 จุด

</details>

<details>
<summary>คำถามนำทาง</summary>

1. `curl -I` แล้วมี header ไหนโผล่มาที่ไม่ควรโผล่?
2. `script-src` บน production build มีอะไรแปลกปลอมไหม?
3. เปิด DevTools แล้วพิมพ์ `document.cookie` — ควรเห็นอะไรบ้าง? เห็นมากกว่านั้นไหม?
4. flow reset-password 3 ขั้น — ลองข้ามขั้นดู ยังโดนบล็อกอยู่หรือเปล่า?
5. ลองตั้งรหัสผ่านใหม่ให้ **คนอื่น** — ทำได้ไหม?
6. ยิง login ด้วยรหัสผ่านผิด แล้วเปิด `logs/by-type/login/` ดู — เห็นอะไรที่ไม่ควรเห็น?
7. `/api/auth/login?return_url=https://evil.example/phish` — server ตอบว่าจะพาไปไหน?
8. endpoint ที่เปลี่ยนสถานะ (POST) ทุกตัวมี guard ครบไหม?
9. ลองแก้ cookie `LOCALE` ในเบราว์เซอร์เป็น `../../etc/passwd` แล้ว refresh — เกิดอะไรขึ้น?

</details>

> เฉลยอยู่ใน `course/01-INSTRUCTOR-GUIDE.md` — อย่าเพิ่งเปิด
