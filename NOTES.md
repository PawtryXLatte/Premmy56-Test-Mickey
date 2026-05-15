# NOTES — เอกสารเตรียมสัมภาษณ์ (Section 5)

ใช้ตอบ "อธิบายโค้ดของตัวเองให้ฟัง" ในวันสัมภาษณ์
*ไม่ใช่ส่วนหนึ่งของส่งงาน — ใช้ทบทวนก่อนสอบ*

---

## 1. โครงสร้าง state ของแอป

มี 2 ก้อน:

| ที่อยู่ | เก็บอะไร | scope | persistence |
|---|---|---|---|
| `AuthContext` (React Context) | session user (id, username, role) | global | `localStorage` |
| `useState` ในแต่ละ page | task list ของหน้านั้น | page-local | `sessionStorage` (ผ่าน mock API) |

**ทำไมไม่ใช้ Redux/Zustand:**
state มี 2 ก้อนเล็กๆ Context พอใช้ — install lib เพิ่ม = bundle ใหญ่ + เขียนเยอะกว่า

**ทำไมไม่ใช้ React Query / SWR:**
ไม่มี cache invalidation ซับซ้อน — fetch ตอน mount ครั้งเดียว `useEffect` ก็พอ

---

## 2. Route Guard — ทำงานยังไง

ดูไฟล์ `src/components/RoleGuard.tsx`

```ts
// flow ของ RoleGuard
1) อ่าน session จาก AuthContext
2) ถ้ายัง !isHydrated → render "กำลังตรวจสอบสิทธิ์…" (กัน flash)
3) ถ้า !user → router.replace('/login')
4) ถ้า user.role !== requiredRole → alert + redirect ไปหน้าของ role ตัวเอง
5) ถ้าผ่านหมด → render children
```

**Q: ทำไมไม่ใช้ Next.js middleware?**
A: middleware.ts รันบน Edge Runtime, อ่าน cookie ได้ แต่ **อ่าน localStorage ไม่ได้**
(localStorage เป็น browser API). ระบบจริงควรใช้ httpOnly cookie + JWT
แล้ว middleware เช็คก่อนถึง page ได้ — เร็วกว่าและปลอดภัยกว่า

**Q: Client-side guard ปลอดภัยพอไหม?**
A: **ไม่พอ** — เป็นแค่ UX layer. Backend ต้องเช็คซ้ำเสมอ
(ดู section-4 — `requireAuth` middleware + role check ฝั่ง server)

---

## 3. Mock API — ทำไม design แบบนี้

ดูไฟล์ `src/lib/api.ts`

```ts
async function login(username: string): Promise<SessionUser> {
  // ...
  return delay({ id, username, fullName, role });
}
```

**Q: ทำไมต้องใช้ Promise + setTimeout?**
A: 2 เหตุผล:
1. **เลียนแบบสภาพจริง** — API จริงมี latency, UI ต้องจัดการ loading/error
2. **บังคับให้เขียน async pattern** — `await`, `useEffect` cleanup, race condition

**Q: ทำไมเก็บ task ใน sessionStorage แทน localStorage?**
A: sessionStorage หายเมื่อปิดแท็บ → จำลองพฤติกรรม "DB ที่ rollback ทุกครั้ง"
ทำให้ทดสอบหลายๆ scenario ได้ง่าย โดยไม่ต้อง clear ด้วยมือ

**Q: ทำไม mock API ก็ check authorization อีกชั้น?**
A: ฝึกนิสัย — backend จริงต้องเช็คเสมอ. แม้ UI ปุ่มจะ disable ไป
แต่ user ที่เปิด DevTools ก็เรียก function ตรงๆ ได้

---

## 4. CRUD Logic

### สร้าง Task (Admin)
```
ผู้ใช้กด "สร้าง" → CreateTaskModal เปิด form
→ submit → createTask() → mock store เพิ่มเข้าไป
→ onCreated callback → setTasks([new, ...prev]) (optimistic)
→ modal ปิด, แสดงผลทันที
```

### เปลี่ยนสถานะ (Employee)
```
กดปุ่ม "Done" → updateTaskStatus({ taskId, newStatus, actor })
→ mock API check role + assignedTo
→ อัปเดต store → return updated task
→ setTasks(prev.map(...)) (replace ตัวเดียว, ไม่ refetch ทั้ง list)
```

---

## 5. Edge Case ที่จัดการแล้ว

| Case | การจัดการ |
|---|---|
| Refresh หน้า | restore session จาก localStorage ใน `AuthContext.useEffect` |
| Employee เข้า /admin ตรง URL | RoleGuard เด้งกลับ /employee |
| Login ผิด username | mock API throw → catch ใน LoginPage → แสดง error |
| Network ช้า | ปุ่มทุกตัวมี `disabled` state + spinner |
| Submit task แต่ title ว่าง | validate ใน CreateTaskModal ก่อนเรียก API |
| Race: 2 user เปลี่ยน task เดียวกัน | mock API replace ตัวเดียว — เคสนี้ตัวสุดท้ายชนะ (ระบบจริงต้องใช้ version field) |
| Logout | clear localStorage + redirect /login |

---

## 6. ถ้าจะเพิ่ม "ระบบลาหยุด"

(คำถามตัวอย่างจากโจทย์)

โครงสร้างเพิ่ม:

**1. DB schema:**
```sql
CREATE TABLE leave_requests (
  id BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL REFERENCES users(id),
  type        ENUM('sick', 'personal', 'vacation'),
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  reason      TEXT,
  status      ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  approved_by BIGINT REFERENCES users(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

**2. Mock API:** เพิ่ม `requestLeave()`, `listMyLeaves()`, `approveLeave()` ใน `lib/api.ts`

**3. UI:**
- หน้า `/employee/leaves` — submit คำขอ + ดูสถานะตัวเอง
- หน้า `/admin/leaves` — list pending + approve/reject
- เพิ่ม nav link ใน `Header.tsx`

**4. Authorization rule:**
- Employee: see/create เฉพาะของตัวเอง
- Admin: see all + approve/reject

**5. ใช้โค้ดเก่าได้ตรงไหน:**
- `RoleGuard` — re-use เลย
- `AuthContext` — re-use เลย
- pattern ของ `CreateTaskModal` — copy มาเป็น `RequestLeaveModal`
- pattern ของ admin table — copy มาเป็น approval table

**คำตอบสั้น:** "ใช้ pattern เดียวกับ task — เพิ่ม table, เพิ่ม API function, เพิ่ม 2 page,
ใช้ RoleGuard เดิม — แก้ของเก่าน้อยมาก เพราะแยก concern ไว้แล้ว"

---

## 7. คำถามที่อาจโดนถามเพิ่ม

| Q | A สั้นๆ |
|---|---|
| ทำไมใช้ App Router (ไม่ใช่ Pages Router)? | เป็น default ตั้งแต่ Next.js 13+, รองรับ Server Components, layouts ซ้อนได้ |
| useEffect ใน LoginPage ทำอะไร? | redirect ออกถ้า login อยู่แล้ว (ไม่ให้เห็นหน้า login ซ้ำ) |
| ทำไมต้อง `let cancelled = false` ใน useEffect? | กัน race: ถ้า component unmount ก่อน Promise resolve, จะไม่ setState บน unmounted comp |
| Optimistic update คืออะไร? | update UI ก่อน API ตอบ → UX ไว แต่ต้อง rollback ถ้า fail (เคสนี้ผม update หลัง resolve เพื่อความง่าย) |
| ทำไม CreateTaskModal เป็น 'use client'? | ใช้ useState + onClick → ต้องรันฝั่ง browser |
| Tailwind ดียังไง? | เขียน CSS แบบ utility, ไม่ต้องตั้งชื่อ class, theme consistent (spacing/color จาก config), purge unused CSS อัตโนมัติ |
