/**
 * @file page.tsx
 * @module auth
 * @tags @tag:ui:screen @tag:flow:auth @tag:data:auth
 * @summary Componente de auth (page.tsx)
 */

import { Suspense } from 'react';
import { LoginPage } from '@/components/auth/LoginPage';

export const dynamic = 'force-dynamic';

export default function LoginRoute() {
  const rawEdition = (process.env.BRAIN_EDITION ?? process.env.NEXT_PUBLIC_BRAIN_EDITION ?? 'founder')
    .trim()
    .toLowerCase();
  const edition = rawEdition === 'client' ? 'client' : 'founder';
  const brandName =
    (process.env.BRAIN_BRAND_NAME ?? process.env.NEXT_PUBLIC_BRAIN_BRAND_NAME ?? 'EspadaWorks').trim() ||
    'EspadaWorks';

  return (
    <Suspense fallback={<div className="p-8 text-sm text-fg-muted">Cargando...</div>}>
      <LoginPage edition={edition} brandName={brandName} />
    </Suspense>
  );
}
