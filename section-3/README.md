# Section 3 — Web Implementation

Next.js 14 (App Router) + TypeScript + Tailwind CSS

## Run

```bash
npm install
npm run dev
# เปิด http://localhost:3000
```

## บัญชีทดสอบ

| Username | Role | URL หลัก |
|---|---|---|
| `admin` | admin | `/admin` |
| `alice` | employee | `/employee` |
| `bob`   | employee | `/employee` |

## โครงสร้าง

```
src/
├── app/
│   ├── layout.tsx          # AuthProvider wrapper
│   ├── page.tsx            # redirect dispatcher (login/admin/employee)
│   ├── login/page.tsx      # หน้า login + dropdown สวมรอย
│   ├── admin/page.tsx      # admin dashboard (ดูทุก task + สร้างใหม่)
│   └── employee/page.tsx   # employee view (เฉพาะของตัวเอง + เปลี่ยนสถานะ)
├── components/
│   ├── RoleGuard.tsx       # client-side route guard
│   ├── Header.tsx          # บาร์ด้านบน + logout
│   ├── StatusBadge.tsx
│   └── CreateTaskModal.tsx
├── context/
│   └── AuthContext.tsx     # React Context + localStorage session
└── lib/
    ├── types.ts
    ├── mock-db.ts          # seed users + tasks
    └── api.ts              # mock API: setTimeout + Promise + sessionStorage
```

## การตัดสินใจสำคัญ

- **Mock API** ใช้ `setTimeout(600ms)` ทุกครั้ง เพื่อให้ UI loading state มีโอกาสโชว์
- **Persistence:** session ใน `localStorage`, tasks ใน `sessionStorage` → refresh แล้วยังอยู่
- **Route guard** เป็น client-side (`RoleGuard`) เพราะ session เก็บใน localStorage
  ระบบจริงควรย้ายไป Next.js middleware + httpOnly cookie + JWT
- **Authorization** check 2 ชั้น: ทั้งใน UI (ปุ่ม disabled) และใน mock API
  เพื่อจำลองว่า backend ก็ต้องเช็คซ้ำเสมอ (อย่าเชื่อ client)
