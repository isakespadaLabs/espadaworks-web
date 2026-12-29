/**
 * @file page.tsx
 * @module auth
 * @tags @tag:ui:screen @tag:flow:auth @tag:data:auth
 * @summary Componente de auth (page.tsx)
 */

import { Suspense } from 'react';
import { LoginPage } from '@/components/auth/LoginPage';
import { getWebAuthMode, nonEmptyEnv } from '@/lib/auth/auth-mode';

export const dynamic = 'force-dynamic';

export default function LoginRoute() {
  const rawEdition = (
    nonEmptyEnv(process.env.BRAIN_EDITION) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_EDITION) ??
    'founder'
  ).toLowerCase();
  const edition = rawEdition === 'client' ? 'client' : 'founder';
  const brandName =
    nonEmptyEnv(process.env.BRAIN_BRAND_NAME) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_BRAND_NAME) ??
    'EspadaWorks';
  const authMode = getWebAuthMode();

  return (
    <Suspense fallback={<div className="p-8 text-sm text-fg-muted">Cargando...</div>}>
      <LoginPage edition={edition} brandName={brandName} authMode={authMode} />
    </Suspense>
  );
}
