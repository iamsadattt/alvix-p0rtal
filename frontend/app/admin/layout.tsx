import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminShell from '@/components/AdminShell';

// UX redirect only (runs in Node.js runtime for Vercel Services compatibility).
// The NestJS API is the real authority for every request.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!cookies().has('access_token')) redirect('/admin-login');
  return <AdminShell>{children}</AdminShell>;
}
