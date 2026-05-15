import type { Task, User } from './types';

/**
 * Mock data store — เก็บใน module-level singleton (in-memory)
 * หาก reload หน้าจะถูก reset เพราะข้อมูลอยู่ฝั่ง server bundle ก็จริง
 * แต่ในที่นี้ใช้แบบ client-side เก็บใน sessionStorage เพื่อให้ persist ระหว่าง refresh
 *
 * NOTE: หน้าที่ของไฟล์นี้คือ "ค่าเริ่มต้น" — ตัวจัดการ state จริงอยู่ใน api.ts
 */

export const seedUsers: User[] = [
  { id: 1, username: 'admin',  fullName: 'Mickey Admin', role: 'admin' },
  { id: 2, username: 'alice',  fullName: 'Alice Smith',  role: 'employee' },
  { id: 3, username: 'bob',    fullName: 'Bob Johnson',  role: 'employee' }
];

export const seedTasks: Task[] = [
  {
    id: 1,
    title: 'ออกแบบหน้า Homepage',
    description: 'รวม wireframe + mockup ใส่ figma',
    status: 'To Do',
    assignedTo: 2,
    createdBy: 1,
    createdAt: '2026-05-10T09:00:00.000Z'
  },
  {
    id: 2,
    title: 'เขียน Header component',
    description: 'responsive + dark mode',
    status: 'In Progress',
    assignedTo: 2,
    createdBy: 1,
    createdAt: '2026-05-11T09:00:00.000Z'
  },
  {
    id: 3,
    title: 'ตั้งค่า React Native',
    description: 'init project + CI',
    status: 'To Do',
    assignedTo: 3,
    createdBy: 1,
    createdAt: '2026-05-12T09:00:00.000Z'
  },
  {
    id: 4,
    title: 'ออกแบบ Login screen',
    status: 'Done',
    assignedTo: 3,
    createdBy: 1,
    createdAt: '2026-05-13T09:00:00.000Z'
  }
];
