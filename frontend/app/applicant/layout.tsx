import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ApplicantShell from '@/components/ApplicantShell';

// UX redirect only (runs in Node.js runtime for Vercel Services compatibility).
// The NestJS API is the real authority for every request.
export default function ApplicantLayout({ children }: { children: React.ReactNode }) {
  if (!cookies().has('access_token')) redirect('/applicant-login');
  return <ApplicantShell>{children}</ApplicantShell>;
}
