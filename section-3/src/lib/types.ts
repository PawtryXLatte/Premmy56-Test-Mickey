export type Role = 'admin' | 'employee';

export type TaskStatus = 'To Do' | 'In Progress' | 'Done';

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  status: TaskStatus;
  assignedTo: number;       // user id
  createdBy: number;        // user id
  createdAt: string;        // ISO date
}

export interface SessionUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}
