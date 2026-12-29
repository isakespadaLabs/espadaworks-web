/**
 * @file layout.tsx
 * @module core
 * @tags @tag:ui:screen @tag:flow:core @tag:data:core
 * @summary Componente core (layout.tsx)
 */

import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { BrainShell } from '@/components/shell/BrainShell';
import { getWebAuthMode, nonEmptyEnv } from '@/lib/auth/auth-mode';
import { getOwnerSession } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function BrainLayout({ children }: { children: ReactNode }) {
  const owner = await getOwnerSession();
  if (!owner) {
    redirect('/login?error=forbidden');
  }

  const rawEdition = (
    nonEmptyEnv(process.env.BRAIN_EDITION) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_EDITION) ??
    'founder'
  ).toLowerCase();
  const initialEdition = rawEdition === 'client' ? 'client' : 'founder';
  const initialBrandName =
    nonEmptyEnv(process.env.BRAIN_BRAND_NAME) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_BRAND_NAME) ??
    'EspadaWorks';
  const authMode = getWebAuthMode();

  return (
    <BrainShell
      ownerEmail={owner.email}
      initialEdition={initialEdition}
      initialBrandName={initialBrandName}
      authMode={authMode}
    >
      {children}
    </BrainShell>
  );
}
