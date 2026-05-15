'use client';

import { useEffect, useState } from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { Header } from '@/components/Header';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { listMyTasks, updateTaskStatus } from '@/lib/api';
import type { Task } from '@/lib/types';

export default function EmployeePage() {
  return (
    <RoleGuard requiredRole="employee">
      <EmployeeInner />
    </RoleGuard>
  );
}

function EmployeeInner() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    listMyTasks(user.id).then((rows) => {
      if (!cancelled) setTasks(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleMarkDone(task: Task) {
    if (!user) return;
    setUpdatingId(task.id);
    try {
      const updated = await updateTaskStatus({
        taskId: task.id,
        newStatus: 'Done',
        actor: user
      });
      // optimistic refresh: replace ตัวเดียวพอ
      setTasks((prev) => prev?.map((t) => (t.id === updated.id ? updated : t)) ?? null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'อัปเดตไม่สำเร็จ');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-3xl p-6">
        <h2 className="text-xl font-semibold text-slate-800">Task ของฉัน</h2>
        <p className="text-sm text-slate-500">
          แสดงเฉพาะ task ที่มอบหมายให้ {user?.fullName}
        </p>

        <section className="mt-6 space-y-3">
          {tasks === null ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
              กำลังโหลด…
            </div>
          ) : tasks.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-500">
              ยังไม่มี task ที่ถูกมอบหมายให้คุณ
            </div>
          ) : (
            tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-slate-800">{t.title}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  {t.description && (
                    <p className="mt-1 text-sm text-slate-500">{t.description}</p>
                  )}
                </div>
                <button
                  onClick={() => handleMarkDone(t)}
                  disabled={t.status === 'Done' || updatingId === t.id}
                  className="ml-4 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t.status === 'Done'
                    ? 'เสร็จแล้ว'
                    : updatingId === t.id
                      ? 'กำลังอัปเดต…'
                      : 'เปลี่ยนเป็น Done'}
                </button>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
