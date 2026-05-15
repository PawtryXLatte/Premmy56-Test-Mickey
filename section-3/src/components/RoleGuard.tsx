'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import type { Role } from '@/lib/types';

interface Props {
  requiredRole: Role;
  children: React.ReactNode;
}

/**
 * Client-side route guard
 *
 * ทำไมไม่ใช้ middleware.ts ของ Next.js?
 * → Session เก็บใน localStorage ซึ่ง edge middleware อ่านไม่ได้
 *   (อ่านได้แค่ cookie/header) ในระบบจริงควรใช้ httpOnly cookie + JWT
 *   แต่โจทย์บอก "ไม่เชื่อมต่อ DB จริง" จึงทำใน client guard ก่อน
 *
 * ลำดับการตัดสินใจ:
 *   1. ยังไม่ hydrate session → แสดง loading (ป้องกัน flash ผิดหน้า)
 *   2. ไม่มี user → /login
 *   3. role ไม่ตรง → redirect ไปหน้าของ role ตัวเอง + แจ้งเตือน
 *   4. role ตรง → render children
 */
export function RoleGuard({ requiredRole, children }: Props) {
  const { user, isHydrated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== requiredRole) {
      // เด้งกลับไปหน้าที่ user มีสิทธิ์เข้าได้
      const fallback = user.role === 'admin' ? '/admin' : '/employee';
      // alert ใช้แทน toast เพื่อไม่ต้องพึ่ง dependency เพิ่ม
      window.alert(`ไม่มีสิทธิ์เข้าถึงหน้านี้ (role: ${user.role}) — กำลังพากลับไปยัง ${fallback}`);
      router.replace(fallback);
    }
  }, [isHydrated, user, requiredRole, router]);

  if (!isHydrated || !user || user.role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        กำลังตรวจสอบสิทธิ์…
      </div>
    );
  }

  return <>{children}</>;
}
