/**
 * @file page.tsx
 * @module assistant
 * @tags @tag:route:brain-assistant @tag:flow:voice-assistant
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
