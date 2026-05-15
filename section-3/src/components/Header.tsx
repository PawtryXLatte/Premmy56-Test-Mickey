'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();

  if (!user) return null;

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
      <div>
        <h1 className="text-lg font-semibold text-slate-800">Project Access Control</h1>
        <p className="text-xs text-slate-500">{user.fullName} · {user.role}</p>
      </div>
      <button
        onClick={() => {
          logout();
          router.replace('/login');
        }}
        className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
      >
        Logout
      </button>
    </header>
  );
}
