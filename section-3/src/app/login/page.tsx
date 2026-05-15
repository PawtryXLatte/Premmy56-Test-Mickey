'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { login } from '@/lib/api';
import { seedUsers } from '@/lib/mock-db';

export default function LoginPage() {
  const router = useRouter();
  const { user, isHydrated, setUser } = useAuth();

  const [username, setUsername] = useState('admin');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ถ้า login อยู่แล้ว เด้งเข้าหน้าตาม role
  useEffect(() => {
    if (!isHydrated) return;
    if (user) router.replace(user.role === 'admin' ? '/admin' : '/employee');
  }, [isHydrated, user, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await login(username);
      setUser(session);
      router.replace(session.role === 'admin' ? '/admin' : '/employee');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-md">
        <h1 className="text-xl font-semibold text-slate-800">เข้าสู่ระบบ</h1>
        <p className="mt-1 text-sm text-slate-500">เลือก user สมมติแล้วกด Login</p>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-slate-700">Username</label>
            <select
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              disabled={submitting}
            >
              {seedUsers.map((u) => (
                <option key={u.id} value={u.username}>
                  {u.username} — {u.fullName} ({u.role})
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-400">
              หรือพิมพ์เองด้านล่าง — ทดสอบ error case ได้
            </p>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              placeholder="พิมพ์ username"
              disabled={submitting}
            />
          </div>

          {error && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            disabled={submitting}
          >
            {submitting ? 'กำลังตรวจสอบ…' : 'Login'}
          </button>
        </form>

        <div className="mt-5 rounded-md bg-slate-50 p-3 text-xs text-slate-600 ring-1 ring-slate-200">
          <div className="font-semibold text-slate-700">บัญชีตัวอย่าง:</div>
          <ul className="mt-1 list-disc pl-4">
            <li><code>admin</code> → /admin (เห็นทุก task, สร้างได้)</li>
            <li><code>alice</code>, <code>bob</code> → /employee (เห็นเฉพาะของตัวเอง)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
