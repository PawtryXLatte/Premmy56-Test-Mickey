'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

/**
 * Root page = redirect dispatcher
 * - ยังไม่ login → /login
 * - admin → /admin
 * - employee → /employee
 */
export default function HomePage() {
  const { user, isHydrated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated) return;
    if (!user) router.replace('/login');
    else if (user.role === 'admin') router.replace('/admin');
    else router.replace('/employee');
  }, [isHydrated, user, router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-slate-500">
      กำลังโหลด…
    </div>
  );
}
