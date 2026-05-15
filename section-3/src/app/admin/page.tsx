'use client';

import { useEffect, useState } from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { Header } from '@/components/Header';
import { StatusBadge } from '@/components/StatusBadge';
import { CreateTaskModal } from '@/components/CreateTaskModal';
import { useAuth } from '@/context/AuthContext';
import { listAllTasks, listEmployees } from '@/lib/api';
import type { Task, User } from '@/lib/types';

export default function AdminPage() {
  return (
    <RoleGuard requiredRole="admin">
      <AdminInner />
    </RoleGuard>
  );
}

function AdminInner() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [employees, setEmployees] = useState<User[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listAllTasks(), listEmployees()]).then(([t, e]) => {
      if (cancelled) return;
      setTasks(t);
      setEmployees(e);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function getAssigneeName(userId: number): string {
    const emp = employees.find((u) => u.id === userId);
    return emp ? emp.fullName : `user#${userId}`;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-5xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">Admin Dashboard</h2>
            <p className="text-sm text-slate-500">
              เห็น Task ทั้งหมดในระบบ — สามารถสร้างและมอบหมายงานได้
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            + สร้าง Task ใหม่
          </button>
        </div>

        <section className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {tasks === null ? (
            <div className="p-8 text-center text-slate-500">กำลังโหลด task…</div>
          ) : tasks.length === 0 ? (
            <div className="p-8 text-center text-slate-500">ยังไม่มี task ในระบบ</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {t.title}
                      {t.description && (
                        <div className="text-xs font-normal text-slate-500">{t.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{getAssigneeName(t.assignedTo)}</td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(t.createdAt).toLocaleDateString('th-TH')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>

      {showCreate && user && (
        <CreateTaskModal
          actor={user}
          onClose={() => setShowCreate(false)}
          onCreated={(task) => setTasks((prev) => (prev ? [task, ...prev] : [task]))}
        />
      )}
    </div>
  );
}
