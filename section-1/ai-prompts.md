# Section 1 — AI Prompts ที่ใช้ออกแบบระบบ

ผมแบ่ง prompt เป็น 4 ขั้นตอน เพราะการสั่ง AI ครั้งเดียวยาวๆ มักได้คำตอบกว้างไม่ลงลึก
จึงเริ่มจาก **คิดภาพรวม → หา edge case → ออกแบบ flow → ตรวจช่องโหว่**

---

## Prompt #1 — เริ่มต้นจากภาพรวม Business Logic

```
ฉันกำลังออกแบบระบบ Project Access Control แบบ role-based มี 2 บทบาท:
- Admin: สร้าง project / มอบหมาย task ให้ใครก็ได้
- Employee: เห็นและแก้สถานะได้เฉพาะ task ของตัวเอง

ช่วยลิสต์ "actor + action + ผลลัพธ์ที่ต้องเกิด" ในรูปแบบตาราง
เพื่อให้ฉันเห็นภาพรวมว่ามี action ทั้งหมดกี่อย่าง
ก่อนจะลงมือเขียน flowchart
```

**เหตุผล:** เริ่มจาก *actor × action matrix* ก่อนวาด flow จะช่วยให้
ไม่ลืม case สำคัญ เช่น "Admin เห็น task ของตัวเองด้วยไหม?", "Employee ลบ task ได้ไหม?"
ถ้ากระโดดไปวาด flow เลยมักลืมรายละเอียดพวกนี้

---

## Prompt #2 — ขุด Edge Case โดยจำลองบทบาท Hacker / QA

```
สมมติว่าคุณเป็น QA engineer ที่ขี้ระแวง + เป็น hacker มือใหม่
ลองคิดว่าระบบ Project Access Control ที่ฉันออกแบบจะพังหรือถูกเจาะได้ยังไง?
ขอ 10 edge case โดยแยกเป็น:
- 5 ข้อด้าน security (เช่น URL tampering, session hijack)
- 5 ข้อด้าน UX/business logic (เช่น race condition, session หมดอายุ)
สำหรับแต่ละข้อ บอก "วิธีโจมตี" และ "วิธีป้องกัน"
```

**เหตุผล:** การให้ AI สวมบทบาท (role-play) ช่วยให้ output มีมุมมองชัดเจน
แทนที่จะเขียนแบบกลางๆ การแยก security vs UX ทำให้ครอบคลุมทั้ง 2 มิติ
ผลลัพธ์เอามาทำเป็นตาราง Edge Cases ใน [flowchart.md](flowchart.md)

---

## Prompt #3 — ออกแบบ Flowchart เป็น 3 flow แยกกัน

```
ช่วยเขียน Mermaid flowchart 3 อันแยกกัน อย่าเอามารวมในไฟล์เดียว
เพราะอ่านยาก:
1) Authentication + Routing flow (login → role check → route guard)
2) Admin workflow (สร้าง / มอบหมาย task)
3) Employee workflow (ดู / เปลี่ยนสถานะ task เฉพาะของตัวเอง)

ข้อกำหนด:
- ใช้ {} แทน decision node, [] แทน process
- ทุก flow ต้องมี "guard / validation" ก่อน mutation
- ใส่จุดที่ระบบ redirect / แสดง error ให้ชัด
```

**เหตุผล:** flowchart ใหญ่อันเดียวจะอ่านไม่ออก แยก 3 อันตาม flow ทำให้
reviewer เห็นชัดว่า "guard อยู่ตรงไหน"
การกำหนด syntax (`{}` vs `[]`) ล่วงหน้าทำให้ Mermaid render สวย ไม่ต้องแก้ทีหลัง

---

## Prompt #4 — Sanity Check (ตรวจตัวเองก่อนส่ง)

```
นี่คือ flowchart ที่ฉันได้ [paste flowchart]
ช่วยตรวจ 3 อย่าง:
1) มี path ไหนที่ Employee สามารถเข้าถึง task ของคนอื่นได้โดยไม่ตั้งใจไหม
2) ถ้า refresh หน้าระหว่าง flow แต่ละจุด ระบบจะ recover ได้ถูกไหม
3) มี action ไหนที่ขาด loading / error state ไหม
ถ้ามีปัญหา บอก "บรรทัดไหนของ flow" และ "ต้องเพิ่มอะไร"
```

**เหตุผล:** AI มักเขียน flow แบบ happy path แล้วลืม recover state
prompt นี้บังคับให้ AI **review งานตัวเอง** เป็น checklist 3 ข้อ
ช่วยจับจุดที่ขาด เช่น "refresh ระหว่างกรอก form แล้วข้อมูลหาย"

---

## สรุปหลักการ Prompt ที่ใช้

| หลักการ | ตัวอย่าง |
|---|---|
| **Specific role** | "สวมบท QA ขี้ระแวง" แทน "ช่วยตรวจให้หน่อย" |
| **กำหนด format output** | "ตาราง 3 คอลัมน์", "Mermaid syntax", "5 ข้อ security + 5 ข้อ UX" |
| **แยกขั้นตอน** | 4 prompt ย่อย ดีกว่า 1 prompt ยาวๆ |
| **Self-review loop** | prompt สุดท้ายให้ AI ตรวจงานตัวเอง |
| **บอก context ก่อน** | ทุก prompt เริ่มด้วย "ฉันกำลัง..." เพื่อ ground AI |
