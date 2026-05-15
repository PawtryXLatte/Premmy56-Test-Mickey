# Intern Test — Mickey

แบบทดสอบคัดเลือกนักศึกษาฝึกงาน (Software Developer / Web Programmer)

## ส่งงานครบ 4/5 ส่วน

| Section | คะแนน | สถานะ | ที่อยู่ |
|---|---|---|---|
| 1. System Design & AI Prompting | 20 | ✅ | [section-1/](section-1/) |
| 2. Tech Stack & DB Design | 15 | ✅ | (ไฟล์นี้ + [section-2/schema.sql](section-2/schema.sql)) |
| 3. Web Implementation | 35 | ✅ | [section-3/](section-3/) |
| 4. Debugging & Code Review | 10 | ✅ | [section-4/](section-4/) |
| 5. Interview | 20 | สอบสด | [NOTES.md](NOTES.md) (เอกสารเตรียม) |

---

## Section 2 — Tech Stack & Database

### 1) Tech Stack ที่เลือกใช้ใน Section 3

| ชั้น | เครื่องมือ | เหตุผลที่เลือก |
|---|---|---|
| **Framework** | **Next.js 14 (App Router)** | มี file-based routing พร้อมใช้, รองรับทั้ง SSR/CSR, deploy ง่าย (Vercel, Docker), middleware สำหรับ guard route ในระบบจริง |
| **Language** | **TypeScript** | type ของ Task / Role / SessionUser ทำให้ refactor ปลอดภัย, จับ bug ตั้งแต่ compile (เช่น พิมพ์ `assigned_to` แทน `assignedTo` จะ error ทันที) |
| **UI** | **React 18 + Tailwind CSS** | React เป็น mainstream ที่สุด หาคนสานต่อง่าย; Tailwind ตัดงาน CSS file management, prototype เร็ว |
| **State** | **React Context + `useState`** | โจทย์เล็กพอ ไม่ต้องใช้ Redux/Zustand — Context สำหรับ session, local state สำหรับแต่ละหน้า |
| **Persistence** | **`localStorage` + `sessionStorage`** | session = localStorage (ข้ามแท็บได้), mock task store = sessionStorage (จำลองพฤติกรรม DB ที่ rollback เมื่อปิดแท็บ) |
| **Mock API** | **Function + `setTimeout` + `Promise`** | จำลอง latency จริง (600ms) เพื่อให้ loading UI ได้โชว์ |

> **ทำไมไม่ใช้ Redux:** state มี 2 ก้อนเท่านั้น (auth + task list ของแต่ละหน้า) ใช้ Context แล้วได้ผล + เขียนน้อยกว่า ไม่ต้อง install lib เพิ่ม
>
> **ทำไมไม่ใช้ React Query:** API เป็น mock ที่เรียกตอน mount ครั้งเดียว ไม่มี cache invalidation ซับซ้อน — `useEffect` ก็พอ

### 2) Database Schema

ดูไฟล์เต็ม + seed data: [section-2/schema.sql](section-2/schema.sql)

**ER diagram (text):**

```
┌──────────────────────┐
│ users                │
├──────────────────────┤
│ id (PK)              │
│ username (UQ)        │
│ full_name            │
│ email (UQ)           │
│ password_hash        │
│ role (admin/employee)│
│ is_active            │
│ created_at, updated_at│
└──────────────────────┘
         │ 1
         │
         │ owns          assigned_to / created_by
         ▼ N           ┌─────────────────┐
┌──────────────────┐   │                 │
│ projects         │   │                 │
├──────────────────┤   │                 │
│ id (PK)          │   │                 │
│ name             │   │                 │
│ description      │   │                 │
│ owner_id (FK→users)  │                 │
│ created_at       │   │                 │
└──────────────────┘   │                 │
         │ 1           │                 │
         │             │                 │
         ▼ N           ▼                 ▼
┌────────────────────────────────────────────┐
│ tasks                                      │
├────────────────────────────────────────────┤
│ id (PK)                                    │
│ project_id (FK→projects, ON DELETE CASCADE)│
│ title, description                         │
│ status (todo/in_progress/done)             │
│ assigned_to (FK→users, ON DELETE SET NULL) │
│ created_by  (FK→users, ON DELETE RESTRICT) │
│ due_date                                   │
│ created_at, updated_at                     │
└────────────────────────────────────────────┘
```

**Relationships:**

| Relation | Cardinality | Cascade Policy |
|---|---|---|
| `users 1—N projects` (owner_id) | 1 admin มีหลาย project | `RESTRICT` — ห้ามลบ user ที่ยัง own project |
| `projects 1—N tasks` (project_id) | 1 project มีหลาย task | `CASCADE` — ลบ project = ลบ task ทั้งหมด |
| `users 1—N tasks` (assigned_to) | 1 user รับผิดชอบหลาย task | `SET NULL` — ลบ user แล้ว task ยังอยู่แต่ assignee เป็น null |
| `users 1—N tasks` (created_by) | 1 admin สร้างหลาย task | `RESTRICT` — กัน orphan |

**Normalization:** ออกแบบเป็น **3NF** — ไม่มีคอลัมน์ซ้ำ, ไม่มี transitive dependency
(role อยู่ใน users ตารางเดียว, ไม่ duplicate ใน tasks)

**ทำไมใช้ ENUM:** บังคับค่า `role` และ `status` ตั้งแต่ DB layer
ปลอดภัยกว่า VARCHAR + check constraint และ query เร็วกว่า

**Index ที่เลือกสร้าง:**
- `idx_tasks_assigned_to` — query "task ของฉัน" บน Employee dashboard ใช้บ่อย
- `idx_tasks_project_id` — list tasks ใน project page
- `idx_tasks_status` — filter "เฉพาะ todo" / dashboard count
- `idx_users_role` — list employees ใน assign dropdown

---

## โครงสร้าง Repository

```
intern-test-mickey/
├── README.md          ← (ไฟล์นี้) Tech stack + DB schema
├── NOTES.md           ← เอกสารเตรียมสัมภาษณ์ section 5
├── section-1/
│   ├── flowchart.md   (Mermaid 3 อัน + edge cases)
│   └── ai-prompts.md  (4 prompts + เหตุผล)
├── section-2/
│   └── schema.sql     (PostgreSQL DDL + seed)
├── section-3/         (Next.js 14 app — รัน `npm install && npm run dev`)
└── section-4/
    ├── tasks.js       (โค้ดที่แก้แล้ว — comment FIX#1-9)
    └── BUGS.md        (อธิบาย 9 bug ที่เจอ)
```

## วิธีรัน Section 3

```bash
cd section-3
npm install
npm run dev
# เปิด http://localhost:3000 → เลือก user แล้ว login
```
