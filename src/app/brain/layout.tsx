/**
 * @file layout.tsx
 * @module core
 * @tags @tag:ui:screen @tag:flow:core @tag:data:core
 * @summary Componente core (layout.tsx)
 */

import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { BrainShell } from '@/components/shell/BrainShell';
import { getOwnerSession } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function BrainLayout({ children }: { children: ReactNode }) {
  const owner = await getOwnerSession();
  if (!owner) {
    redirect('/login?error=forbidden');
  }

  const rawEdition = (process.env.BRAIN_EDITION ?? process.env.NEXT_PUBLIC_BRAIN_EDITION ?? 'founder')
    .trim()
    .toLowerCase();
  const initialEdition = rawEdition === 'client' ? 'client' : 'founder';
  const initialBrandName =
    (process.env.BRAIN_BRAND_NAME ?? process.env.NEXT_PUBLIC_BRAIN_BRAND_NAME ?? 'EspadaWorks').trim() ||
    'EspadaWorks';

  return (
    <BrainShell
      ownerEmail={owner.email}
      initialEdition={initialEdition}
      initialBrandName={initialBrandName}
    >
      {children}
    </BrainShell>
  );
}
