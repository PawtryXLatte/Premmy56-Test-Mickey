'use client';

import type { SessionUser, Task, TaskStatus, User } from './types';
import { seedTasks, seedUsers } from './mock-db';

/**
 * Mock API Layer
 * ทุกฟังก์ชันคืน Promise + setTimeout เพื่อจำลอง network latency
 *
 * State persistence: ใช้ sessionStorage เพื่อให้ refresh แล้วข้อมูลยังอยู่ในแท็บนั้น
 * (จะหายเมื่อปิดแท็บ — เลียนแบบพฤติกรรมเหมือน DB ที่ rollback ทุก session)
 */

const LATENCY_MS = 600;
const STORAGE_KEY_TASKS = 'mock_tasks';
const STORAGE_KEY_USERS = 'mock_users';

function delay<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function delayReject<T = never>(message: string, ms = LATENCY_MS): Promise<T> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms));
}

function loadTasks(): Task[] {
  if (typeof window === 'undefined') return seedTasks;
  const raw = window.sessionStorage.getItem(STORAGE_KEY_TASKS);
  if (!raw) {
    window.sessionStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(seedTasks));
    return [...seedTasks];
  }
  try {
    return JSON.parse(raw) as Task[];
  } catch {
    return [...seedTasks];
  }
}

function saveTasks(tasks: Task[]) {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
}

function loadUsers(): User[] {
  if (typeof window === 'undefined') return seedUsers;
  const raw = window.sessionStorage.getItem(STORAGE_KEY_USERS);
  if (!raw) {
    window.sessionStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(seedUsers));
    return [...seedUsers];
  }
  try {
    return JSON.parse(raw) as User[];
  } catch {
    return [...seedUsers];
  }
}

// ----------------------------------------------------------------------
// Auth
// ----------------------------------------------------------------------
export async function login(username: string): Promise<SessionUser> {
  const users = loadUsers();
  const user = users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
  if (!user) {
    return delayReject<SessionUser>('ไม่พบผู้ใช้งานนี้ในระบบ');
  }
  return delay({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role
  });
}

// ----------------------------------------------------------------------
// Users
// ----------------------------------------------------------------------
export async function listEmployees(): Promise<User[]> {
  const users = loadUsers().filter((u) => u.role === 'employee');
  return delay(users, 300);
}

// ----------------------------------------------------------------------
// Tasks
// ----------------------------------------------------------------------
export async function listAllTasks(): Promise<Task[]> {
  return delay(loadTasks());
}

export async function listMyTasks(userId: number): Promise<Task[]> {
  const tasks = loadTasks().filter((t) => t.assignedTo === userId);
  return delay(tasks);
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  assignedTo: number;
  createdBy: number;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const tasks = loadTasks();
  const nextId = tasks.length === 0 ? 1 : Math.max(...tasks.map((t) => t.id)) + 1;
  const newTask: Task = {
    id: nextId,
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    status: 'To Do',
    assignedTo: input.assignedTo,
    createdBy: input.createdBy,
    createdAt: new Date().toISOString()
  };
  saveTasks([newTask, ...tasks]);
  return delay(newTask);
}

export interface UpdateStatusInput {
  taskId: number;
  newStatus: TaskStatus;
  actor: SessionUser;
}

/**
 * จำลอง backend authorization check
 * Admin → แก้ task ไหนก็ได้
 * Employee → แก้ได้เฉพาะ task ที่ assigned_to === userId
 */
export async function updateTaskStatus(input: UpdateStatusInput): Promise<Task> {
  const tasks = loadTasks();
  const target = tasks.find((t) => t.id === input.taskId);
  if (!target) {
    return delayReject<Task>('ไม่พบ task นี้');
  }
  const isAdmin = input.actor.role === 'admin';
  const isAssignee = target.assignedTo === input.actor.id;
  if (!isAdmin && !isAssignee) {
    return delayReject<Task>('ไม่มีสิทธิ์แก้ไข task นี้');
  }
  const updated: Task = { ...target, status: input.newStatus };
  saveTasks(tasks.map((t) => (t.id === input.taskId ? updated : t)));
  return delay(updated);
}
