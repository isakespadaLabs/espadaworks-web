/**
 * @file StudioPieceRenderPanel.tsx
 * @module studio
 * @tags @tag:ui:panel @tag:flow:studio @tag:data:studio
 * @summary Panel de Google Drive /raw/, envío por MCP/cola al editor GPU y bucle de revisión v1..vN.
 */
'use client';

import { ExternalLink, FolderOpen, Pencil, Play, RefreshCw, RotateCcw, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { StudioPiece } from '@/lib/brain/studio.client';

function safeUrl(raw: string | null | undefined): string | null {
  const clean = (raw ?? '').trim();
  if (!clean) return null;
  try {
    const u = new URL(clean);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

interface StudioPieceRenderPanelProps {
  piece: StudioPiece;
  driveConfigured: boolean;
  busy: 'drive' | 'dispatch' | 'revise' | 'save' | null;
  onSaveDriveUrl: (url: string | null) => Promise<boolean>;
  onCheckDrive: () => Promise<void>;
  onDispatch: () => Promise<void>;
  onRevise: (feedback: string) => Promise<boolean>;
}

export function StudioPieceRenderPanel({
  piece,
  driveConfigured,
  busy,
  onSaveDriveUrl,
  onCheckDrive,
  onDispatch,
  onRevise,
}: StudioPieceRenderPanelProps) {
  const [manualDriveUrl, setManualDriveUrl] = useState(piece.drive_folder_url ?? '');
  const [editingDriveUrl, setEditingDriveUrl] = useState(false);
  const [revisionText, setRevisionText] = useState('');

  useEffect(() => {
    setManualDriveUrl(piece.drive_folder_url ?? '');
  }, [piece.drive_folder_url]);

  const latestVersion = piece.versions[0] ?? null;
  const driveLink = safeUrl(piece.drive_folder_url);
  const outputLink = safeUrl(latestVersion?.drive_output_url);
  const isBusy = busy !== null;

  async function submitDriveUrl() {
    const ok = await onSaveDriveUrl(manualDriveUrl.trim() || null);
    if (ok) setEditingDriveUrl(false);
  }

  async function submitRevision() {
    const clean = revisionText.trim();
    if (clean.length < 3) return;
    const ok = await onRevise(clean);
    if (ok) setRevisionText('');
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-bg/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-fg">
          <FolderOpen className="h-4 w-4 text-accent" />
          <span>Carpeta Drive `/raw/`</span>
          <StatusBadge tone={piece.detected_raw_files_json.length > 0 ? 'success' : 'neutral'}>
            {piece.detected_raw_files_json.length} archivo(s)
          </StatusBadge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {driveLink && (
            <>
              <a
                href={driveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-fg hover:bg-surface-muted"
              >
                Abrir Drive
                <ExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setEditingDriveUrl((v) => !v)}
                aria-label="Editar URL de Google Drive"
                className="rounded-lg border border-border bg-surface p-1.5 text-fg-muted hover:text-fg disabled:opacity-50"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          {driveConfigured && (
            <ActionButton
              variant="secondary"
              loading={busy === 'drive'}
              disabled={isBusy}
              onClick={() => void onCheckDrive()}
              className="px-2.5 py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Comprobar Drive
            </ActionButton>
          )}
          <ActionButton
            variant="primary"
            loading={busy === 'dispatch'}
            disabled={isBusy || latestVersion?.status === 'queued' || latestVersion?.status === 'rendering'}
            onClick={() => void onDispatch()}
            className="px-3 py-1.5 text-xs"
          >
            <Send className="h-3.5 w-3.5" />
            {latestVersion ? `Re-render (v${latestVersion.version_num + 1})` : 'Enviar al Editor'}
          </ActionButton>
        </div>
      </div>

      {(!driveLink || editingDriveUrl) && (
        <div className="flex gap-2">
          <input
            value={manualDriveUrl}
            onChange={(e) => setManualDriveUrl(e.target.value)}
            placeholder="Pega URL de tu carpeta Drive /raw/ (vacío para limpiar)"
            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-fg"
          />
          <ActionButton
            variant="secondary"
            loading={busy === 'save'}
            disabled={isBusy}
            onClick={() => void submitDriveUrl()}
            className="px-2.5 py-1.5 text-xs"
          >
            Guardar ruta
          </ActionButton>
        </div>
      )}

      {piece.detected_raw_files_json.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px] text-fg-muted">
          {piece.detected_raw_files_json.map((f) => (
            <span key={f.id} className="rounded border border-border bg-surface px-2 py-0.5 font-mono">
              {f.name} ({Math.max(1, Math.round(f.size_bytes / 1_048_576))} MB)
            </span>
          ))}
        </div>
      )}

      {latestVersion && (
        <div className="space-y-2 border-t border-border/70 pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-fg">Vídeo generado · v{latestVersion.version_num}</span>
              <StatusBadge
                tone={
                  latestVersion.status === 'ready'
                    ? 'success'
                    : latestVersion.status === 'failed'
                      ? 'danger'
                      : 'info'
                }
              >
                {latestVersion.status === 'ready'
                  ? 'Listo'
                  : latestVersion.status === 'failed'
                    ? 'Error'
                    : latestVersion.status === 'rendering'
                      ? 'Renderizando'
                      : 'En cola (esperando PC)'}
              </StatusBadge>
              {latestVersion.render_seconds != null && (
                <span className="text-fg-muted">{latestVersion.render_seconds} s</span>
              )}
            </div>
            {outputLink && (
              <a
                href={outputLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5" />
                Ver v{latestVersion.version_num} en Drive
              </a>
            )}
          </div>
          {latestVersion.drive_output_path && (
            <div className="truncate font-mono text-[11px] text-fg-muted">
              Ruta: {latestVersion.drive_output_path}
            </div>
          )}
          {latestVersion.error_message && (
            <div className="text-xs text-red-400">{latestVersion.error_message}</div>
          )}

          {(latestVersion.status === 'ready' || latestVersion.status === 'failed') && (
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <input
                value={revisionText}
                onChange={(e) => setRevisionText(e.target.value)}
                placeholder="Comenta fallos o ajustes (ej. 'en 0:08 cambia el plano y sube subtítulos')"
                className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-fg"
              />
              <ActionButton
                variant="secondary"
                loading={busy === 'revise'}
                disabled={isBusy || revisionText.trim().length < 3}
                onClick={() => void submitRevision()}
                className="px-3 py-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Re-enviar con cambios
              </ActionButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
