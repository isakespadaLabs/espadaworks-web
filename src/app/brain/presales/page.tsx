/**
 * @file page.tsx
 * @module presales
 * @tags @tag:ui:screen @tag:flow:presales-studio @tag:data:presales
 * @summary Ruta privada /brain/presales para estimaciones pre-venta IA y maquetas visuales.
 */
import { Suspense } from 'react';
import { PresalesStudioPage } from '@/components/presales/PresalesStudioPage';

export default function BrainPresalesRoute() {
  return (
    <Suspense fallback={<div className="text-sm text-fg-muted">Cargando Pre-venta IA...</div>}>
      <PresalesStudioPage />
    </Suspense>
  );
}
