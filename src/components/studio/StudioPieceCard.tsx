/**
 * @file StudioPieceCard.tsx
 * @module studio
 * @tags @tag:ui:card @tag:flow:studio @tag:data:studio
 * @summary Tarjeta compacta orientada a rodaje y subida directa por fila de clip (gancho compacto + filas accionables + Drive/Editor).
 */
'use client';

import { CheckCircle2, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  studioApi,
  uploadFileToDriveResumable,
  type ContentPieceStatus,
  type StudioChannel,
  type StudioPiece,
  type StudioShotItem,
} from '@/lib/brain/studio.client';
import { StudioPieceRenderPanel } from './StudioPieceRenderPanel';
import { StudioShotRow } from './StudioShotRow';

const DAY_LABELS: Record<string, string> = {
  mon: 'Lun',
  tue: 'Mar',
  wed: 'Mié',
  thu: 'Jue',
  fri: 'Vie',
  sat: 'Sáb',
  sun: 'Dom',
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
  const [uploadingShot, setUploadingShot] = useState<{ shotId: string; pct: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeHook = piece.hooks_json[piece.selected_hook_idx] ?? piece.hooks_json[0] ?? null;

  // Unifica tomas + carriles para que tanto piezas nuevas como ya generadas muestren filas completas
  const unifiedRows = useMemo<Array<{ shot: StudioShotItem; sayText: string }>>(() => {
    if (piece.shots_checklist_json.length > 0) {
      return piece.shots_checklist_json.map((shot, idx) => ({
        shot,
        sayText: shot.say_hint?.trim() || piece.rails_json[idx]?.idea_to_communicate || '',
      }));
    }
    return piece.rails_json.map((rail, idx) => ({
      shot: {
        id: `s${idx + 1}`,
        label: rail.visual_hint || `Clip ${idx + 1}`,
        kind: 'talking_head' as const,
        duration_hint: rail.time_hint || '',
        say_hint: rail.idea_to_communicate,
        already_recorded: false,
      },
      sayText: rail.idea_to_communicate,
    }));
  }, [piece.shots_checklist_json, piece.rails_json]);

  const doneCount = unifiedRows.filter((r) => Boolean(r.shot.uploaded_file_id) || r.shot.already_recorded).length;
  const allDone = unifiedRows.length > 0 && doneCount === unifiedRows.length;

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

  function currentShotsArray(): StudioShotItem[] {
    return piece.shots_checklist_json.length > 0
      ? piece.shots_checklist_json
      : unifiedRows.map((r) => r.shot);
  }

  async function handleToggleShot(shotId: string) {
    const nextShots = currentShotsArray().map((s) =>
      s.id === shotId ? { ...s, already_recorded: !s.already_recorded } : s,
    );
    await patchPiece({ shots_checklist_json: nextShots });
  }

  async function handleClearShotFile(shotId: string) {
    const nextShots = currentShotsArray().map((s) =>
      s.id === shotId
        ? {
            ...s,
            already_recorded: false,
            uploaded_file_id: null,
            uploaded_file_name: null,
            uploaded_file_size: null,
            uploaded_file_url: null,
          }
        : s,
    );
    await patchPiece({ shots_checklist_json: nextShots });
  }

  async function handleUploadShotFile(shotId: string, file: File) {
    if (file.size <= 0) {
      setError('El archivo seleccionado está vacío (0 bytes).');
      return;
    }
    setUploadingShot({ shotId, pct: 0 });
    setError(null);
    setNotice(null);
    try {
      const mimeType = file.type || 'video/mp4';
      const session = await studioApi.createShotUploadSession(piece.id, shotId, {
        file_name: file.name,
        mime_type: mimeType,
        size_bytes: file.size,
        origin: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      const uploaded = await uploadFileToDriveResumable(session.uploadUrl, file, session.mimeType, (pct) => {
        setUploadingShot({ shotId, pct });
      });
      const attached = await studioApi.attachShotFile(piece.id, shotId, {
        file_id: uploaded.id,
        file_name: uploaded.name,
        mime_type: uploaded.mimeType,
        size_bytes: uploaded.size,
        web_view_url: uploaded.webViewLink,
      });
      onUpdated({ ...attached.piece, versions: piece.versions });
      setNotice(`Clip "${uploaded.name}" subido a Drive.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} Puedes usar "Abrir Drive" como alternativa.`
          : 'No se pudo subir el clip a Drive.',
      );
    } finally {
      setUploadingShot(null);
    }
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
          ? `${res.files.length} archivo(s) sincronizados desde Drive.`
          : res.folderCreated
            ? 'Carpeta creada en Drive.'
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

  const isDisabled = busy !== null || uploadingShot !== null;

  // Vista ultra-compacta para Stories diarias (1 sola fila limpia)
  if (piece.format === 'story') {
    const storyDone = piece.status === 'published' || piece.status === 'approved';
    const storyIdea = piece.rails_json[0]?.idea_to_communicate || piece.closing_idea;
    return (
      <SurfaceCard
        className={`flex flex-wrap items-center justify-between gap-3 py-3 ${
          storyDone ? 'border-emerald-500/40 bg-emerald-500/5' : ''
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => void patchPiece({ status: storyDone ? 'planned' : 'published' })}
            className={`shrink-0 rounded-full p-1 transition ${
              storyDone ? 'text-emerald-500' : 'text-fg-muted hover:text-emerald-500'
            }`}
            aria-label="Marcar Story publicada"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          <StatusBadge tone="info">{DAY_LABELS[piece.scheduled_day] ?? piece.scheduled_day}</StatusBadge>
          <StatusBadge>STORY</StatusBadge>
          {channel && <StatusBadge>{channel.handle || channel.name}</StatusBadge>}
          <div className="min-w-0 flex-1 truncate text-xs text-fg">
            <strong>{piece.title}</strong>
            {storyIdea && <span className="ml-1.5 text-fg-muted">— {storyIdea}</span>}
          </div>
        </div>
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => void handleDelete()}
          aria-label="Eliminar Story"
          className="rounded-lg p-1 text-fg-muted hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard className="space-y-3">
      {/* Cabecera compacta */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <StatusBadge tone="info">{DAY_LABELS[piece.scheduled_day] ?? piece.scheduled_day}</StatusBadge>
          <h3 className="text-sm font-semibold text-fg sm:text-base">{piece.title}</h3>
          {channel && <StatusBadge>{channel.handle || channel.name}</StatusBadge>}
          {piece.collab_channel_handle && (
            <StatusBadge tone="success">Collab {piece.collab_channel_handle}</StatusBadge>
          )}
          <StatusBadge tone={allDone ? 'success' : doneCount > 0 ? 'warning' : 'neutral'}>
            {doneCount}/{unifiedRows.length} clips
          </StatusBadge>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Cambiar estado"
            value={piece.status}
            disabled={isDisabled}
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
            disabled={isDisabled}
            onClick={() => void handleDelete()}
            aria-label="Eliminar pieza"
            className="rounded-lg p-1.5 text-fg-muted hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Franja compacta de Gancho (1 sola línea con selector rápido 1 | 2 | 3) */}
      {activeHook && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-xs">
          <div className="min-w-0 flex-1">
            <span className="mr-1.5 font-semibold uppercase tracking-wide text-accent">Gancho:</span>
            <span className="font-medium text-fg">&ldquo;{activeHook.text}&rdquo;</span>
            {activeHook.opening_visual && (
              <span className="ml-2 text-[11px] text-fg-muted">({activeHook.opening_visual})</span>
            )}
          </div>
          {piece.hooks_json.length > 1 && (
            <div className="flex shrink-0 items-center gap-1">
              {piece.hooks_json.map((h, idx) => (
                <button
                  key={`${h.angle}-${idx}`}
                  type="button"
                  disabled={isDisabled}
                  title={h.text}
                  onClick={() => void patchPiece({ selected_hook_idx: idx })}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition disabled:opacity-50 ${
                    idx === piece.selected_hook_idx
                      ? 'bg-accent text-accent-fg'
                      : 'border border-border bg-surface text-fg-muted hover:text-fg'
                  }`}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Lista directa de clips a grabar y subir (1 fila = 1 clip → verde al subir) */}
      <div className="space-y-1.5">
        {unifiedRows.map((row, idx) => (
          <StudioShotRow
            key={row.shot.id}
            index={idx}
            shot={row.shot}
            sayText={row.sayText}
            driveConfigured={driveConfigured}
            uploadProgress={uploadingShot?.shotId === row.shot.id ? uploadingShot.pct : null}
            disabled={isDisabled}
            onUploadFile={(shotId, file) => void handleUploadShotFile(shotId, file)}
            onToggleRecorded={(shotId) => void handleToggleShot(shotId)}
            onClearFile={(shotId) => void handleClearShotFile(shotId)}
          />
        ))}
        {piece.closing_idea && (
          <div className="px-1 pt-0.5 text-[11px] text-fg-muted">
            <strong className="text-fg">Cierre:</strong> {piece.closing_idea}
          </div>
        )}
      </div>

      {/* Barra inferior compacta: Drive + Enviar al Editor + Vídeo generado / Revisión */}
      <StudioPieceRenderPanel
        piece={piece}
        driveConfigured={driveConfigured}
        busy={busy ?? (uploadingShot ? 'drive' : null)}
        onSaveDriveUrl={(url) => patchPiece({ drive_folder_url: url })}
        onCheckDrive={handleCheckDrive}
        onDispatch={handleDispatch}
        onRevise={handleRevise}
      />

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
