/**
 * @file page.tsx
 * @module studio
 * @tags @tag:ui:screen @tag:flow:studio @tag:data:studio
 * @summary Ruta privada /brain/studio para gestionar Proyectos → Cuentas, carriles semanales, Google Drive y envíos al editor espada-studio.
 */
import { StudioWorkspace } from '@/components/studio/StudioWorkspace';

export default function BrainStudioPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Estudio de Contenido y Vídeo</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Organiza proyectos multi-cuenta, genera carriles semanales, detecta clips en Google Drive y
          envía ediciones o correcciones por MCP/cola a tu editor local GPU.
        </p>
      </div>
      <StudioWorkspace />
    </div>
  );
}
