'use client';

import { useEffect, useState } from 'react';
import { listEmployees, createTask } from '@/lib/api';
import type { SessionUser, Task, User } from '@/lib/types';

interface Props {
  actor: SessionUser;
  onClose: () => void;
  onCreated: (task: Task) => void;
}

export function CreateTaskModal({ actor, onClose, onCreated }: Props) {
  const [employees, setEmployees] = useState<User[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState<number | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listEmployees().then((rows) => {
      if (cancelled) return;
      setEmployees(rows);
      if (rows.length > 0) setAssignedTo(rows[0].id);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('กรุณาใส่ title');
      return;
    }
    if (typeof assignedTo !== 'number') {
      setError('กรุณาเลือกผู้รับมอบหมาย');
      return;
    }
    setSubmitting(true);
    try {
      const task = await createTask({
        title,
        description,
        assignedTo,
        createdBy: actor.id
      });
      onCreated(task);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-slate-800">สร้าง Task ใหม่</h2>
        <p className="mt-1 text-sm text-slate-500">มอบหมายงานให้พนักงาน</p>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-slate-700">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              placeholder="ตั้งชื่องาน"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              placeholder="(เลือกเขียนเพิ่มได้)"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Assign to</label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(Number(e.target.value))}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} (@{emp.username})
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
              disabled={submitting}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="rounded-md bg-slate-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
              disabled={submitting}
            >
              {submitting ? 'กำลังสร้าง…' : 'สร้าง Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
