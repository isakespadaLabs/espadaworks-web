/**
 * @file page.tsx
 * @module assistant
 * @tags @tag:ui:screen @tag:flow:voice-assistant @tag:data:assistant
 * @summary Ruta privada /brain/assistant para historial de Telegram Voz y chat directo con Brain.
 */
import { Suspense } from 'react';
import { AssistantPage } from '@/components/assistant/AssistantPage';

export default function BrainAssistantRoute() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-fg-muted">Cargando Cerebro Vivo…</div>}>
      <AssistantPage />
    </Suspense>
  );
}
