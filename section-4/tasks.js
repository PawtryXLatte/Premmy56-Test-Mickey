const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// PATCH /api/tasks/:id/status
// FIX: ใช้ requireAuth middleware ดึง userId/userRole จาก JWT/session
//      ไม่รับจาก req.body เพราะ client ปลอมได้
const ALLOWED_STATUS = new Set(['To Do', 'In Progress', 'Done']);

router.patch('/api/tasks/:id/status', requireAuth, async (req, res) => {
  const taskId = Number.parseInt(req.params.id, 10);
  const { newStatus } = req.body;

  // FIX #1: validate taskId เป็นเลขจริง (กัน path เน่า + กัน NaN ลง query)
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return res.status(400).json({ message: 'Invalid task id' });
  }

  // FIX #2: whitelist status — กันไม่ให้เซตค่าเพี้ยน เช่น "Deleted"
  if (!ALLOWED_STATUS.has(newStatus)) {
    return res.status(400).json({ message: 'Invalid status value' });
  }

  // FIX #3: ดึง user จาก auth middleware (ไม่เชื่อค่าจาก body)
  const { id: userId, role: userRole } = req.user;

  try {
    // FIX #4 (SQL Injection): ใช้ parameterized query แทน string interpolation
    //         เดิมเปิดช่องให้ยิง  /api/tasks/1; DROP TABLE tasks-- /status  ได้
    const result = await db.query(
      'SELECT id, assigned_to, status FROM tasks WHERE id = $1',
      [taskId]
    );
    const task = result.rows[0];

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // FIX #5: เปลี่ยน == เป็น === กัน type coercion
    //         เดิม userRole == 'admin' จะเป็น true ถ้า userRole = ['admin']
    //         และ task.assigned_to == userId จะ true ถ้า userId = "5 OR 1=1"
    const isAdmin     = userRole === 'admin';
    const isAssignee  = task.assigned_to === userId;

    if (!isAdmin && !isAssignee) {
      return res.status(403).json({ message: 'No permission to edit this task' });
    }

    // FIX #6 (SQL Injection #2): UPDATE ก็ต้อง parameterize เช่นกัน
    // FIX #7: ใช้ RETURNING * เพื่อได้ task ที่อัปเดตแล้วจริงๆ
    //         เดิม return task ตัวเก่า (status เก่า) — ข้อมูลผิด
    const updated = await db.query(
      `UPDATE tasks
         SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, project_id, title, status, assigned_to, updated_at`,
      [newStatus, taskId]
    );

    return res.status(200).json({
      message: 'Status updated successfully',
      task: updated.rows[0],
      // FIX #8: ลบ password ออกจาก response — ห้าม leak ความลับ
      //         เดิม spread req.body.password กลับไปให้ client (โง่มาก)
      updatedBy: { id: userId, role: userRole }
    });

  } catch (err) {
    // FIX #9: ไม่ส่ง err.message กลับ client (อาจ leak schema / SQL state)
    //         log ฝั่ง server แทน + ส่ง generic message
    console.error('[PATCH /tasks/:id/status]', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
