# Section 1 — System Design Flowchart

## ระบบ: Project Access Control

ระบบจัดการสิทธิ์การเข้าถึงข้อมูลโครงการ แบ่ง User เป็น 2 บทบาท:

- **Admin** — จัดการ Project / Task ได้ทั้งหมด, มอบหมายงานให้ Employee
- **Employee** — เห็น/แก้ไขเฉพาะ Task ที่ได้รับมอบหมาย

---

## 1) Authentication & Routing Flow

```mermaid
flowchart TD
    Start([User เปิดเว็บ]) --> CheckSession{มี session<br/>อยู่หรือไม่?}
    CheckSession -- มี --> RoleCheck1{Role อะไร?}
    CheckSession -- ไม่มี --> LoginPage[หน้า /login]

    LoginPage --> SubmitLogin[กรอก Username<br/>หรือเลือกจาก dropdown]
    SubmitLogin --> CallAPI[เรียก mock API<br/>setTimeout 800ms]
    CallAPI --> ValidUser{พบ user<br/>ใน mock data?}
    ValidUser -- ไม่พบ --> ShowError[แสดง error message]
    ShowError --> LoginPage
    ValidUser -- พบ --> SaveSession[บันทึก session<br/>localStorage / cookie]
    SaveSession --> RoleCheck1

    RoleCheck1 -- Admin --> AdminPage[/admin]
    RoleCheck1 -- Employee --> EmployeePage[/employee]

    AdminPage --> RouteGuardA{User เป็น Admin?}
    RouteGuardA -- ใช่ --> AdminUI[แสดง UI Admin]
    RouteGuardA -- ไม่ --> Redirect1[Redirect ไป /employee<br/>+ toast 'No permission']

    EmployeePage --> RouteGuardE{User เป็น Employee?}
    RouteGuardE -- ใช่ --> EmployeeUI[แสดง UI Employee]
    RouteGuardE -- ไม่ --> Redirect2[Redirect ไป /admin<br/>+ toast 'No permission']
```

---

## 2) Admin Workflow (สร้าง Task / มอบหมายงาน)

```mermaid
flowchart TD
    A([Admin เข้า /admin]) --> List[ดึง Tasks ทั้งหมด<br/>จาก mock store]
    List --> ShowList[แสดง Task list<br/>+ ปุ่ม 'สร้าง Task ใหม่']
    ShowList --> Action{เลือก action}
    Action -- สร้าง --> Modal[เปิด form<br/>title / assignee / project]
    Modal --> Validate{ข้อมูลครบ?}
    Validate -- ไม่ --> Modal
    Validate -- ครบ --> Save[เพิ่ม task เข้า mock store<br/>status = 'To Do']
    Save --> Refresh[refresh list ทันที]
    Refresh --> ShowList
    Action -- ดูรายละเอียด --> Detail[แสดง task detail]
```

---

## 3) Employee Workflow (เปลี่ยนสถานะ Task)

```mermaid
flowchart TD
    A([Employee เข้า /employee]) --> Filter[ดึงเฉพาะ Task ที่<br/>assigned_to == userId]
    Filter --> ShowMyTasks[แสดงรายการ Task ของฉัน]
    ShowMyTasks --> Click{กดปุ่ม<br/>'เปลี่ยนสถานะ'?}
    Click -- ใช่ --> AuthCheck{assigned_to<br/>== userId?}
    AuthCheck -- ไม่ --> Deny[แจ้ง 'ไม่มีสิทธิ์']
    AuthCheck -- ใช่ --> StatusToggle{สถานะปัจจุบัน?}
    StatusToggle -- 'To Do' --> SetDone[เปลี่ยนเป็น 'Done']
    StatusToggle -- 'Done' --> NoOp[ไม่ทำอะไร / undo<br/>ตามนโยบาย]
    SetDone --> UpdateStore[อัปเดต mock store]
    UpdateStore --> ShowMyTasks
```

---

## 4) Edge Cases ที่ออกแบบครอบคลุม

| # | Edge case | วิธีจัดการ |
|---|---|---|
| 1 | Employee ยิง URL `/admin` ตรงๆ | Middleware redirect + toast |
| 2 | Admin ยิง URL `/employee` ตรงๆ | Middleware redirect + toast |
| 3 | Session หมดอายุระหว่างใช้งาน | ดัก 401 → redirect `/login` |
| 4 | กรอก username ไม่มีอยู่จริง | API mock ตอบ 404 → toast error |
| 5 | Network ช้า / API ค้าง | Loading state + ปุ่ม disabled |
| 6 | Employee กด "เปลี่ยนสถานะ" task ที่ไม่ใช่ของตัวเอง (เช่นโดนเปลี่ยน assigned_to ระหว่างทาง) | Re-check ฝั่ง server ก่อน update (ส่วน 4 เน้นเรื่องนี้) |
| 7 | Refresh หน้า | Restore session จาก localStorage |
| 8 | Logout | เคลียร์ session + redirect `/login` |
| 9 | Admin มอบหมายงานให้ user ที่ไม่มี | Validate ใน form ก่อน submit |
| 10 | Race condition (2 admin update task เดียวกัน) | Optimistic update + rollback ถ้า fail (real backend ใช้ version field) |
