/**
 * @file StudioWorkspace.tsx
 * @module studio
 * @tags @tag:ui:panel @tag:flow:studio @tag:data:studio
 * @summary Panel principal de /brain/studio: Proyectos → Cuentas, calendario semanal, generación IA en carriles y puente a espada-studio.
 */
'use client';

import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  shiftIsoWeek,
  studioApi,
  type StudioChannel,
  type StudioPiece,
  type StudioProject,
  type StudioWorkspaceData,
} from '@/lib/brain/studio.client';
import { StudioPieceCard } from './StudioPieceCard';
import { StudioProjectModal } from './StudioProjectModal';

export function StudioWorkspace() {
  const [workspace, setWorkspace] = useState<StudioWorkspaceData | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedChannelId, setSelectedChannelId] = useState<string>('all');
  const [weekKey, setWeekKey] = useState<string>('');
  const [pieces, setPieces] = useState<StudioPiece[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPieces, setLoadingPieces] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [reminding, setReminding] = useState(false);
  const [deletingChannelId, setDeletingChannelId] = useState<string | null>(null);
  const [focusNote, setFocusNote] = useState('');
  const [replacePlanned, setReplacePlanned] = useState(false);
  const [qualityTier, setQualityTier] = useState<'C' | 'B' | 'A'>('C');
  const [modalMode, setModalMode] = useState<'project' | 'channel' | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const piecesReqIdRef = useRef(0);
  const selectionRef = useRef({ projectId: '', channelId: 'all', weekKey: '' });

  useEffect(() => {
    selectionRef.current = { projectId: selectedProjectId, channelId: selectedChannelId, weekKey };
  }, [selectedProjectId, selectedChannelId, weekKey]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ws = await studioApi.getWorkspace();
      setWorkspace(ws);
      setWeekKey((prev) => prev || ws.currentWeekKey);
      setSelectedProjectId((prev) => {
        if (prev && ws.projects.some((p) => p.id === prev)) return prev;
        return ws.projects[0]?.id ?? '';
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar Estudio de Vídeo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const loadPieces = useCallback(async (override?: { projectId: string; channelId: string; weekKey: string }) => {
    const projectId = override?.projectId ?? selectedProjectId;
    const channelId = override?.channelId ?? selectedChannelId;
    const targetWeek = override?.weekKey ?? weekKey;
    const reqId = ++piecesReqIdRef.current;

    if (!projectId || !targetWeek) {
      setPieces([]);
      setLoadingPieces(false);
      return;
    }
    setLoadingPieces(true);
    setError(null);
    try {
      const res = await studioApi.listPieces({
        project_id: projectId,
        channel_id: channelId === 'all' ? undefined : channelId,
        week_key: targetWeek,
      });
      if (reqId !== piecesReqIdRef.current) return;
      setPieces(res.pieces);
    } catch (err) {
      if (reqId !== piecesReqIdRef.current) return;
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las piezas.');
    } finally {
      if (reqId === piecesReqIdRef.current) setLoadingPieces(false);
    }
  }, [selectedProjectId, selectedChannelId, weekKey]);

  useEffect(() => {
    void loadPieces();
  }, [loadPieces]);

  const activeProject: StudioProject | null = useMemo(
    () => workspace?.projects.find((p) => p.id === selectedProjectId) ?? null,
    [workspace, selectedProjectId],
  );

  const projectChannels: StudioChannel[] = useMemo(
    () => (workspace?.channels ?? []).filter((c) => c.project_id === selectedProjectId),
    [workspace, selectedProjectId],
  );

  const channelMap = useMemo(
    () => new Map((workspace?.channels ?? []).map((c) => [c.id, c])),
    [workspace],
  );

  async function handleGenerateWeek() {
    if (!activeProject) return;
    const targetProjectId = activeProject.id;
    const targetWeekKey = weekKey;
    setGenerating(true);
    setError(null);
    setBanner(null);
    try {
      const res = await studioApi.generateWeek(targetProjectId, {
        week_key: targetWeekKey,
        focus_note: focusNote.trim() || undefined,
        replace_planned: replacePlanned,
        quality_tier: qualityTier,
      });
      setFocusNote('');
      setBanner(
        `Semana ${res.weekKey} generada (${res.pieces.length} piezas · ${res.model}): ${res.weekSummary}`,
      );
      const current = selectionRef.current;
      if (current.projectId === targetProjectId && current.weekKey === targetWeekKey) {
        await loadPieces(current);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar la semana.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleRemindStories() {
    setReminding(true);
    setError(null);
    try {
      const res = await studioApi.remindTodayStories();
      setBanner(
        res.sent > 0
          ? `Enviados ${res.sent} recordatorio(s) de Story de hoy a Telegram.`
          : 'No había Stories pendientes de recordar para hoy.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error enviando recordatorios.');
    } finally {
      setReminding(false);
    }
  }

  async function handleDeleteChannel(channelId: string) {
    if (deletingChannelId) return;
    setDeletingChannelId(channelId);
    setError(null);
    try {
      await studioApi.deleteChannel(channelId);
      setPieces((prev) => prev.filter((p) => p.channel_id !== channelId));
      if (selectedChannelId === channelId) setSelectedChannelId('all');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando cuenta.');
    } finally {
      setDeletingChannelId(null);
    }
  }

  if (loading) {
    return <SurfaceCard className="text-sm text-fg-muted">Cargando Estudio de Contenido…</SurfaceCard>;
  }

  return (
    <div className="space-y-5">
      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Clapperboard className="h-5 w-5 text-accent" />
            {workspace && (
              <>
                <StatusBadge tone={workspace.driveConfigured ? 'success' : 'warning'}>
                  {workspace.driveConfigured ? 'Google Drive OAuth listo' : 'Drive manual (sin OAuth)'}
                </StatusBadge>
                <StatusBadge tone={workspace.workerConfigured ? 'success' : 'warning'}>
                  {workspace.workerConfigured ? 'Worker GPU autenticado' : 'Falta STUDIO_WORKER_TOKEN'}
                </StatusBadge>
                {workspace.mcpServerSlug && <StatusBadge>MCP: {workspace.mcpServerSlug}</StatusBadge>}
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              variant="secondary"
              loading={reminding}
              disabled={!workspace}
              onClick={() => void handleRemindStories()}
              className="text-xs"
            >
              <Bell className="h-3.5 w-3.5" />
              Recordar Stories hoy
            </ActionButton>
            <ActionButton disabled={!workspace} onClick={() => setModalMode('project')} className="text-xs">
              <Plus className="h-3.5 w-3.5" />
              Nuevo proyecto
            </ActionButton>
          </div>
        </div>

        {!workspace ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-400">
            <span>No se pudo conectar con el módulo Studio del Brain.</span>
            <ActionButton variant="secondary" onClick={() => void loadWorkspace()} className="text-xs">
              Reintentar
            </ActionButton>
          </div>
        ) : workspace.projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-bg p-6 text-center text-sm text-fg-muted">
            Crea tu primer <strong>Proyecto de Contenido</strong> (por ejemplo: tu app principal con sus
            cuentas coordinadas, o un canal personal <code>raw</code> conectado a tu Memoria Viva).
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {workspace?.projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedProjectId(p.id);
                  setSelectedChannelId('all');
                }}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  p.id === selectedProjectId
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-border bg-bg text-fg-muted hover:text-fg'
                }`}
              >
                {p.name}
                {p.use_living_memory ? ' · 🧠' : ''}
              </button>
            ))}
          </div>
        )}
      </SurfaceCard>

      {banner && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-600 dark:text-emerald-400">
          {banner}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
          {error}
        </div>
      )}

      {activeProject && (
        <>
          <SurfaceCard className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-fg">{activeProject.name}</h2>
                {activeProject.goal_md && (
                  <p className="mt-0.5 text-xs text-fg-muted">{activeProject.goal_md}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeekKey((w) => shiftIsoWeek(w, -1))}
                  aria-label="Semana anterior"
                  className="rounded-lg border border-border bg-bg p-1.5 text-fg-muted hover:text-fg"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-1.5 font-mono text-xs font-medium text-fg">
                  <Calendar className="h-3.5 w-3.5 text-accent" />
                  {weekKey}
                </span>
                <button
                  type="button"
                  onClick={() => setWeekKey((w) => shiftIsoWeek(w, 1))}
                  aria-label="Semana siguiente"
                  className="rounded-lg border border-border bg-bg p-1.5 text-fg-muted hover:text-fg"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedChannelId('all')}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  selectedChannelId === 'all'
                    ? 'border-accent bg-accent/15 text-fg'
                    : 'border-border bg-bg text-fg-muted'
                }`}
              >
                Todas las cuentas ({projectChannels.length})
              </button>
              {projectChannels.map((ch) => (
                <div key={ch.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedChannelId(ch.id)}
                    className={`rounded-l-md border px-2.5 py-1 text-xs font-medium ${
                      selectedChannelId === ch.id
                        ? 'border-accent bg-accent/15 text-fg'
                        : 'border-border bg-bg text-fg-muted'
                    }`}
                  >
                    {ch.handle || ch.name} · {ch.default_edit_profile}
                  </button>
                  <button
                    type="button"
                    disabled={deletingChannelId !== null}
                    onClick={() => void handleDeleteChannel(ch.id)}
                    aria-label={`Eliminar cuenta ${ch.name}`}
                    className="rounded-r-md border border-l-0 border-border bg-bg px-1.5 py-1 text-fg-muted hover:text-red-500 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <ActionButton
                variant="secondary"
                onClick={() => setModalMode('channel')}
                className="px-2.5 py-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Añadir cuenta
              </ActionButton>
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg p-3 sm:flex-row sm:items-center">
              <input
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="Foco puntual opcional para esta semana (ej. 'vuelta al gym tras lesión + día 1 a 3')"
                className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-fg"
              />
              <select
                aria-label="Tier IA"
                value={qualityTier}
                onChange={(e) => setQualityTier(e.target.value as 'C' | 'B' | 'A')}
                className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-fg"
              >
                <option value="C">Tier C (0 €)</option>
                <option value="B">Tier B</option>
                <option value="A">Tier A</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                <input
                  type="checkbox"
                  checked={replacePlanned}
                  onChange={(e) => setReplacePlanned(e.target.checked)}
                />
                <span>Reemplazar planificadas</span>
              </label>
              <ActionButton
                loading={generating}
                disabled={projectChannels.length === 0}
                onClick={() => void handleGenerateWeek()}
                className="text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generar semana
              </ActionButton>
            </div>
          </SurfaceCard>

          {loadingPieces ? (
            <SurfaceCard className="text-sm text-fg-muted">Cargando piezas de {weekKey}…</SurfaceCard>
          ) : pieces.length === 0 ? (
            <SurfaceCard className="text-center text-sm text-fg-muted">
              No hay piezas todavía en <strong>{weekKey}</strong>. Añade al menos una cuenta y pulsa{' '}
              <strong>Generar semana</strong>.
            </SurfaceCard>
          ) : (
            <div className="grid gap-4">
              {pieces.map((piece) => (
                <StudioPieceCard
                  key={piece.id}
                  piece={piece}
                  channel={channelMap.get(piece.channel_id)}
                  driveConfigured={Boolean(workspace?.driveConfigured)}
                  onUpdated={(next) =>
                    setPieces((prev) => prev.map((item) => (item.id === next.id ? next : item)))
                  }
                  onDeleted={(id) => setPieces((prev) => prev.filter((item) => item.id !== id))}
                />
              ))}
            </div>
          )}
        </>
      )}

      <StudioProjectModal
        mode={modalMode}
        activeProject={activeProject}
        onClose={() => setModalMode(null)}
        onProjectCreated={(created) => {
          setWorkspace((prev) =>
            prev ? { ...prev, projects: [created, ...prev.projects] } : prev,
          );
          if (!workspace) void loadWorkspace();
          setSelectedProjectId(created.id);
          setSelectedChannelId('all');
        }}
        onChannelCreated={(created) => {
          setWorkspace((prev) =>
            prev ? { ...prev, channels: [...prev.channels, created] } : prev,
          );
        }}
      />
    </div>
  );
}
