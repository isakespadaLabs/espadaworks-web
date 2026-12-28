import { redirect } from 'next/navigation';
import { LandingPage } from '@/components/public/LandingPage';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const edition = (process.env.BRAIN_EDITION ?? process.env.NEXT_PUBLIC_BRAIN_EDITION ?? 'founder')
    .trim()
    .toLowerCase();
  if (edition === 'client') {
    redirect('/brain');
  }
  return <LandingPage />;
}
