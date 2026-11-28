# requests/ — ยิง API จาก VS Code โดยไม่ต้องลง Postman

ติดตั้ง extension **REST Client** (humao.rest-client) แล้วเปิดไฟล์ `.http` ในโฟลเดอร์นี้
จะมีปุ่ม **Send Request** เล็ก ๆ ขึ้นเหนือแต่ละ request — กดแล้วดูผลได้เลย

REST Client เก็บ cookie ให้อัตโนมัติ (เหมือนเบราว์เซอร์) — แต่ **ไม่แนบ `x-csrf-token` ให้เอง**
ดังนั้นทุก request ที่เป็น POST/PUT/DELETE ในไฟล์เหล่านี้จะต้องใส่ header เอง
วิธีหาค่า: เปิด DevTools → Application → Cookies → คัดลอกค่า `CSRF_TOKEN` มาวางในตัวแปร `@csrf` ด้านบนของไฟล์

> นี่คือสิ่งที่ `libs/apiClient.ts` ทำให้อัตโนมัติเวลาเรียกจากหน้าเว็บ
