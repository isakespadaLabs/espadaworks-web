/**
 * @file page.tsx
 * @module app
 * @tags @tag:ui:screen @tag:flow:core @tag:data:core
 * @summary Componente core (page.tsx)
 */

import { redirect } from 'next/navigation';
import { LandingPage } from '@/components/public/LandingPage';
import { nonEmptyEnv } from '@/lib/auth/auth-mode';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const edition = (
    nonEmptyEnv(process.env.BRAIN_EDITION) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_EDITION) ??
    'founder'
  ).toLowerCase();
  if (edition === 'client') {
    redirect('/brain');
  }
  return <LandingPage />;
}
