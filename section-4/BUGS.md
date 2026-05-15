# Section 4 — Bug Report & Fixes

ไฟล์: `routes/tasks.js` — endpoint `PATCH /api/tasks/:id/status`

โค้ด **รันได้** และ **ทำงานในเคสปกติได้** แต่มีบั๊ก/ช่องโหว่ซ่อนอยู่ **9 จุด**
แบ่งเป็น 3 หมวด:

- **Critical (Security):** 5 จุด — รั่ว, โดนเจาะได้
- **Logic Bugs:** 2 จุด — return ข้อมูลผิด / behavior ผิด
- **Hardening:** 2 จุด — practice ดีที่ควรทำ

---

## 🔴 Critical: Security Issues

### Bug #1 — SQL Injection ใน SELECT (บรรทัด 106)

```js
const result = await db.query(
  `SELECT * FROM tasks WHERE id = ${taskId}`   // ❌
);
```

**ปัญหา:** `taskId` มาจาก `req.params.id` แล้วเอา interpolate ลง query ตรงๆ
ผู้โจมตียิง `GET /api/tasks/1 OR 1=1; DROP TABLE tasks-- /status` ได้

**แก้:** ใช้ parameterized query
```js
await db.query('SELECT id, assigned_to, status FROM tasks WHERE id = $1', [taskId]);
```
และ `parseInt(req.params.id, 10)` ก่อน + ตรวจ `Number.isInteger`
(บอนัส: เลิก `SELECT *` — เลือกเฉพาะ field ที่ใช้)

---

### Bug #2 — SQL Injection ใน UPDATE (บรรทัด 119)

```js
await db.query(
  `UPDATE tasks SET status = '${newStatus}' WHERE id = ${taskId}`   // ❌
);
```

**ปัญหา:** ทั้ง `newStatus` และ `taskId` ถูก interpolate
ผู้โจมตีส่ง `newStatus = "Done'; DELETE FROM users--"` แล้วฐานข้อมูลพัง

**แก้:** parameterized query + whitelist `newStatus` ก่อน
```js
const ALLOWED_STATUS = new Set(['To Do', 'In Progress', 'Done']);
if (!ALLOWED_STATUS.has(newStatus)) return res.status(400).json(...);

await db.query(
  'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
  [newStatus, taskId]
);
```

---

### Bug #3 — เชื่อ `userId` / `userRole` จาก client (บรรทัด 101)

```js
const { newStatus, userId, userRole } = req.body;   // ❌
```

**ปัญหา:** Client ส่ง `userRole: "admin"` มาเองได้ตลอดเวลา
= **Privilege Escalation** ใครก็เป็น admin ได้ ใครก็แก้ task ของคนอื่นได้

**แก้:** ดึง user จาก auth middleware (JWT / session) แทน
```js
router.patch('/api/tasks/:id/status', requireAuth, async (req, res) => {
  const { id: userId, role: userRole } = req.user;   // ✅ มาจาก token ที่ verify แล้ว
});
```

---

### Bug #4 — Loose equality `==` (บรรทัด 115)

```js
if (userRole == 'admin' || task.assigned_to == userId) { ... }   // ❌
```

**ปัญหา:** `==` ทำ type coercion — โดนหลอกได้หลายรูป
- ส่ง `userId = "5"` (string) → `task.assigned_to == "5"` true แม้ฐานเก็บเป็น number
- ส่ง `userRole = ['admin']` → `['admin'] == 'admin'` เป็น true (JS quirk)

**แก้:** `===` + แยกเป็นตัวแปรอ่านง่าย
```js
const isAdmin    = userRole === 'admin';
const isAssignee = task.assigned_to === userId;
if (!isAdmin && !isAssignee) return res.status(403).json(...);
```

---

### Bug #5 — Leak password ใน response (บรรทัด 125)

```js
updatedBy: { id: userId, role: userRole, password: req.body.password }   // ❌❌❌
```

**ปัญหา:** ส่ง password กลับไปให้ client — ขึ้นใน DevTools Network tab
อาจถูก log ที่ proxy / CDN / monitoring tool ตามทาง

**แก้:** ลบทิ้ง — ไม่มีเหตุผลให้ส่ง password กลับเลย
```js
updatedBy: { id: userId, role: userRole }
```

---

## 🟡 Logic Bugs

### Bug #6 — Return `task` ตัวเก่า (บรรทัด 124)

```js
const task = result.rows[0];        // task ตัวก่อน update
// ... update เรียบร้อย ...
return res.json({ task: task });    // ❌ ส่ง state เก่ากลับ
```

**ปัญหา:** Client ได้ `status: 'To Do'` ทั้งที่เพิ่ง update เป็น `'Done'`
UI ฝั่ง frontend จะ render ข้อมูลผิด ต้องเรียก GET ซ้ำ

**แก้:** ใช้ `RETURNING *` ของ Postgres
```js
const updated = await db.query(
  'UPDATE tasks SET status = $1 ... RETURNING *',
  [newStatus, taskId]
);
return res.json({ task: updated.rows[0] });
```

---

### Bug #7 — ไม่ validate `newStatus` (บรรทัด 119)

**ปัญหา:** เซตค่าอะไรก็ได้ลง column `status` เช่น `"Deleted"`, `"PWNED"`,
หรือ string ยาว 10 MB
หาก column เป็น VARCHAR ไม่จำกัดความยาว = พื้นที่หาย / index พัง

**แก้:** whitelist (รวมกับ Bug #2)

---

## 🟢 Hardening (ควรทำ)

### Bug #8 — Leak error message (บรรทัด 131)

```js
return res.status(500).json({ error: err.message });   // ❌
```

**ปัญหา:** error ของ DB อาจมี SQL state, schema name, table name
ช่วยให้ผู้โจมตี enumerate ระบบได้

**แก้:** log ฝั่ง server, ส่ง generic message ให้ client
```js
console.error('[PATCH /tasks/:id/status]', err);
return res.status(500).json({ message: 'Internal server error' });
```

---

### Bug #9 — ไม่มี request validation layer

**ปัญหา:** ไม่ได้ตรวจ:
- `taskId` เป็นตัวเลข
- `req.body.newStatus` ถูกส่งมาจริงไหม
- `req.body` เป็น object ไหม (อาจเป็น null / array)

**แก้:** ใช้ schema validator เช่น `zod` / `joi`
```js
const Body = z.object({ newStatus: z.enum(['To Do', 'In Progress', 'Done']) });
const { newStatus } = Body.parse(req.body);
```

---

## สรุปการแก้ไข

ดูโค้ดที่แก้แล้วใน [tasks.js](tasks.js) — มี comment `// FIX #N` กำกับทุกจุดให้เทียบได้

| # | หมวด | ความรุนแรง | แก้ด้วย |
|---|---|---|---|
| 1 | SQL Injection (SELECT) | 🔴 Critical | parameterized query |
| 2 | SQL Injection (UPDATE) | 🔴 Critical | parameterized query + whitelist |
| 3 | Trust client role | 🔴 Critical | requireAuth middleware |
| 4 | Loose equality | 🔴 Critical | `===` + variable rename |
| 5 | Leak password | 🔴 Critical | ลบออกจาก response |
| 6 | Return stale data | 🟡 Logic | `RETURNING *` |
| 7 | Unvalidated status | 🟡 Logic | whitelist |
| 8 | Leak error | 🟢 Hardening | generic message + log |
| 9 | No validation layer | 🟢 Hardening | zod / joi schema |
