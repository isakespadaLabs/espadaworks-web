/**
 * @file StudioPieceCard.tsx
 * @module studio
 * @tags @tag:ui:card @tag:flow:studio @tag:data:studio
 * @summary Tarjeta interactiva de una pieza semanal: ganchos seleccionables, carriles, checklist de tomas y panel de Drive/Render.
 */
'use client';

import { CheckCircle2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  studioApi,
  type ContentPieceStatus,
  type StudioChannel,
  type StudioPiece,
} from '@/lib/brain/studio.client';
import { StudioPieceRenderPanel } from './StudioPieceRenderPanel';

const DAY_LABELS: Record<string, string> = {
  mon: 'Lunes',
  tue: 'Martes',
  wed: 'Miércoles',
  thu: 'Jueves',
  fri: 'Viernes',
  sat: 'Sábado',
  sun: 'Domingo',
};

const STATUS_META: Record<
  ContentPieceStatus,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  planned: { label: 'Planificada', tone: 'neutral' },
  recording: { label: 'Grabando', tone: 'info' },
  ready_to_edit: { label: 'Clips listos', tone: 'warning' },
  editing: { label: 'Editando GPU', tone: 'info' },
  in_review: { label: 'En revisión', tone: 'warning' },
  approved: { label: 'Aprobada', tone: 'success' },
  published: { label: 'Publicada', tone: 'success' },
  archived: { label: 'Archivada', tone: 'neutral' },
};

interface StudioPieceCardProps {
  piece: StudioPiece;
  channel: StudioChannel | undefined;
  driveConfigured: boolean;
  onUpdated: (piece: StudioPiece) => void;
  onDeleted: (pieceId: string) => void;
}

export function StudioPieceCard({
  piece,
  channel,
  driveConfigured,
  onUpdated,
  onDeleted,
}: StudioPieceCardProps) {
  const [busy, setBusy] = useState<'drive' | 'dispatch' | 'revise' | 'save' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const meta = STATUS_META[piece.status];

  async function patchPiece(patch: Record<string, unknown>): Promise<boolean> {
    setBusy('save');
    setError(null);
    try {
      const updated = await studioApi.updatePiece(piece.id, patch);
      onUpdated({ ...updated, versions: piece.versions });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando cambio.');
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function handleToggleShot(shotId: string) {
    const nextShots = piece.shots_checklist_json.map((s) =>
      s.id === shotId ? { ...s, already_recorded: !s.already_recorded } : s,
    );
    await patchPiece({ shots_checklist_json: nextShots });
  }

  async function handleCheckDrive() {
    setBusy('drive');
    setError(null);
    setNotice(null);
    try {
      const res = await studioApi.checkDrive(piece.id);
      onUpdated({ ...res.piece, versions: piece.versions });
      setNotice(
        res.files.length > 0
          ? `${res.files.length} archivo(s) detectados en Drive /raw/.`
          : res.folderCreated
            ? 'Carpeta creada en Google Drive. Sube tus clips desde el móvil.'
            : 'Carpeta Drive vacía todavía.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo comprobar Google Drive.');
    } finally {
      setBusy(null);
    }
  }

  async function handleDispatch() {
    setBusy('dispatch');
    setError(null);
    setNotice(null);
    try {
      const res = await studioApi.dispatchPiece(piece.id);
      onUpdated({ ...res.piece, versions: [res.version, ...piece.versions] });
      setNotice(res.note);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar al editor.');
    } finally {
      setBusy(null);
    }
  }

  async function handleRevise(feedback: string): Promise<boolean> {
    setBusy('revise');
    setError(null);
    setNotice(null);
    try {
      const res = await studioApi.revisePiece(piece.id, { revision_feedback: feedback });
      onUpdated({ ...res.piece, versions: [res.version, ...piece.versions] });
      setNotice(`v${res.version.version_num} solicitada: ${res.note}`);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la revisión.');
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    setBusy('save');
    try {
      await studioApi.deletePiece(piece.id);
      onDeleted(piece.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar.');
      setBusy(null);
    }
  }

  return (
    <SurfaceCard className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge tone="info">{DAY_LABELS[piece.scheduled_day] ?? piece.scheduled_day}</StatusBadge>
            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
            <StatusBadge>{piece.format.toUpperCase()}</StatusBadge>
            {channel && <StatusBadge>{channel.handle || channel.name}</StatusBadge>}
            {piece.collab_channel_handle && (
              <StatusBadge tone="success">Collab {piece.collab_channel_handle}</StatusBadge>
            )}
          </div>
          <h3 className="text-base font-semibold text-fg">{piece.title}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Cambiar estado"
            value={piece.status}
            disabled={busy !== null}
            onChange={(e) => void patchPiece({ status: e.target.value })}
            className="rounded-lg border border-border bg-bg px-2 py-1 text-xs text-fg"
          >
            {(Object.keys(STATUS_META) as ContentPieceStatus[]).map((st) => (
              <option key={st} value={st}>
                {STATUS_META[st].label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleDelete()}
            aria-label="Eliminar pieza"
            className="rounded-lg p-1.5 text-fg-muted hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {piece.hooks_json.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
            Ganchos (elige 1)
          </div>
          <div className="grid gap-1.5">
            {piece.hooks_json.map((hook, idx) => {
              const selected = idx === piece.selected_hook_idx;
              return (
                <button
                  key={`${hook.angle}-${idx}`}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void patchPiece({ selected_hook_idx: idx })}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition disabled:opacity-60 ${
                    selected
                      ? 'border-accent bg-accent/10 text-fg'
                      : 'border-border bg-bg text-fg-muted hover:text-fg'
                  }`}
                >
                  <div className="font-medium text-fg">
                    {selected ? '✓ ' : ''}
                    &ldquo;{hook.text}&rdquo;
                  </div>
                  {hook.opening_visual && (
                    <div className="mt-0.5 text-[11px] text-fg-muted">
                      [{hook.angle}] Visual 0s: {hook.opening_visual}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {piece.rails_json.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
            Carriles del cuerpo (qué comunicar a tu aire)
          </div>
          <div className="space-y-1.5 rounded-lg border border-border bg-bg p-3 text-xs">
            {piece.rails_json.map((rail) => (
              <div key={rail.order} className="flex gap-2">
                <span className="shrink-0 font-mono text-fg-muted">
                  {rail.time_hint || `#${rail.order}`}
                </span>
                <div>
                  <span className="text-fg">{rail.idea_to_communicate}</span>
                  {rail.visual_hint && (
                    <span className="ml-1.5 text-fg-muted">({rail.visual_hint})</span>
                  )}
                </div>
              </div>
            ))}
            {piece.closing_idea && (
              <div className="border-t border-border/60 pt-1.5 text-fg-muted">
                <strong className="text-fg">Cierre abierto:</strong> {piece.closing_idea}
              </div>
            )}
          </div>
        </div>
      )}

      {piece.shots_checklist_json.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
            Tomas a grabar
          </div>
          <div className="flex flex-wrap gap-2">
            {piece.shots_checklist_json.map((shot) => (
              <button
                key={shot.id}
                type="button"
                disabled={busy !== null}
                onClick={() => void handleToggleShot(shot.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-60 ${
                  shot.already_recorded
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 line-through dark:text-emerald-400'
                    : 'border-border bg-bg text-fg'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{shot.label}</span>
                {shot.duration_hint && <span className="text-fg-muted">({shot.duration_hint})</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {piece.format !== 'story' && (
        <StudioPieceRenderPanel
          piece={piece}
          driveConfigured={driveConfigured}
          busy={busy}
          onSaveDriveUrl={(url) => patchPiece({ drive_folder_url: url })}
          onCheckDrive={handleCheckDrive}
          onDispatch={handleDispatch}
          onRevise={handleRevise}
        />
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-600 dark:text-emerald-400">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400">
          {error}
        </div>
      )}
    </SurfaceCard>
  );
}
