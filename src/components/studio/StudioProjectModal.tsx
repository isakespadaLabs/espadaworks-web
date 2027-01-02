/**
 * @file StudioProjectModal.tsx
 * @module studio
 * @tags @tag:ui:modal @tag:flow:studio @tag:data:studio
 * @summary Modal para crear Proyectos (Flujos de contenido) y Cuentas/Canales asociados.
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { DialogModal } from '@/components/ui/DialogModal';
import {
  studioApi,
  type ContentEditProfile,
  type ContentPlatform,
  type ContentWeekDay,
  type StudioChannel,
  type StudioProject,
} from '@/lib/brain/studio.client';

interface StudioProjectModalProps {
  mode: 'project' | 'channel' | null;
  activeProject: StudioProject | null;
  onClose: () => void;
  onProjectCreated: (project: StudioProject) => void;
  onChannelCreated: (channel: StudioChannel) => void;
}

const WEEK_DAYS: Array<{ key: ContentWeekDay; label: string }> = [
  { key: 'mon', label: 'Lun' },
  { key: 'tue', label: 'Mar' },
  { key: 'wed', label: 'Mié' },
  { key: 'thu', label: 'Jue' },
  { key: 'fri', label: 'Vie' },
  { key: 'sat', label: 'Sáb' },
  { key: 'sun', label: 'Dom' },
];

export function StudioProjectModal({
  mode,
  activeProject,
  onClose,
  onProjectCreated,
  onChannelCreated,
}: StudioProjectModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Project fields
  const [projName, setProjName] = useState('');
  const [goalMd, setGoalMd] = useState('');
  const [nicheBrief, setNicheBrief] = useState('');
  const [competitorsRaw, setCompetitorsRaw] = useState('');
  const [antiCopy, setAntiCopy] = useState('');
  const [useLivingMemory, setUseLivingMemory] = useState(false);
  const [driveRootUrl, setDriveRootUrl] = useState('');

  // Channel fields
  const [chName, setChName] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chPlatform, setChPlatform] = useState<ContentPlatform>('multi');
  const [chRole, setChRole] = useState('');
  const [chProfile, setChProfile] = useState<ContentEditProfile>('short');
  const [chShorts, setChShorts] = useState(3);
  const [chLongs, setChLongs] = useState(0);
  const [chStoriesDaily, setChStoriesDaily] = useState(true);
  const [chDays, setChDays] = useState<ContentWeekDay[]>(['mon', 'wed', 'fri']);
  const [chVoiceRules, setChVoiceRules] = useState('');
  const openSeqRef = useRef(0);

  function resetForms() {
    setError(null);
    setProjName('');
    setGoalMd('');
    setNicheBrief('');
    setCompetitorsRaw('');
    setAntiCopy('');
    setUseLivingMemory(false);
    setDriveRootUrl('');
    setChName('');
    setChHandle('');
    setChPlatform('multi');
    setChRole('');
    setChProfile('short');
    setChShorts(3);
    setChLongs(0);
    setChStoriesDaily(true);
    setChDays(['mon', 'wed', 'fri']);
    setChVoiceRules('');
  }

  useEffect(() => {
    openSeqRef.current += 1;
    resetForms();
  }, [mode]);

  function handleSafeClose() {
    if (saving) return;
    onClose();
  }

  function toggleDay(day: ContentWeekDay) {
    setChDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  }

  async function handleSubmitProject(e: React.FormEvent) {
    e.preventDefault();
    if (!projName.trim() || saving) return;
    const seq = openSeqRef.current;
    setSaving(true);
    setError(null);
    try {
      const handles = competitorsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await studioApi.createProject({
        name: projName.trim(),
        goal_md: goalMd.trim(),
        niche_brief: nicheBrief.trim(),
        competitor_handles: handles,
        anti_copy_rules_md: antiCopy.trim(),
        use_living_memory: useLivingMemory,
        drive_root_folder_url: driveRootUrl.trim() || null,
      });
      onProjectCreated(created);
      if (openSeqRef.current === seq) {
        resetForms();
        onClose();
      }
    } catch (err) {
      if (openSeqRef.current === seq) {
        setError(err instanceof Error ? err.message : 'No se pudo crear el proyecto.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProject || !chName.trim() || saving) return;
    const seq = openSeqRef.current;
    setSaving(true);
    setError(null);
    try {
      const created = await studioApi.createChannel({
        project_id: activeProject.id,
        name: chName.trim(),
        handle: chHandle.trim(),
        platform: chPlatform,
        role_goal_md: chRole.trim(),
        weekly_cadence: {
          shorts_per_week: chShorts,
          long_videos_per_week: chLongs,
          stories_daily: chStoriesDaily,
          preferred_days: chDays.length > 0 ? chDays : ['mon', 'wed', 'fri'],
        },
        voice_rules_md: chVoiceRules.trim(),
        default_edit_profile: chProfile,
      });
      onChannelCreated(created);
      if (openSeqRef.current === seq) {
        resetForms();
        onClose();
      }
    } catch (err) {
      if (openSeqRef.current === seq) {
        setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogModal
      open={mode !== null}
      title={mode === 'project' ? 'Nuevo Proyecto de Contenido' : `Añadir Cuenta a ${activeProject?.name ?? ''}`}
      description={
        mode === 'project'
          ? 'Un proyecto coordina una o varias cuentas bajo el mismo objetivo, radar de nicho y reglas.'
          : 'Define el rol, plataforma, cadencia semanal y estilo de edición de esta cuenta.'
      }
      onClose={handleSafeClose}
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      {mode === 'project' ? (
        <form onSubmit={handleSubmitProject} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">Nombre del proyecto</label>
            <input
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="Ej. Lanzamiento App, Vlog Personal Raw, Canal Principal..."
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">Objetivo principal</label>
            <textarea
              rows={2}
              value={goalMd}
              onChange={(e) => setGoalMd(e.target.value)}
              placeholder="Qué quieres conseguir con este flujo (hype, descargas, comunidad cercana...)"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">Nicho y audiencia</label>
            <textarea
              rows={2}
              value={nicheBrief}
              onChange={(e) => setNicheBrief(e.target.value)}
              placeholder="Audiencia objetivo, temas que funcionan, tono del nicho..."
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">
              Cuentas referentes / competencia (separadas por coma)
            </label>
            <input
              value={competitorsRaw}
              onChange={(e) => setCompetitorsRaw(e.target.value)}
              placeholder="@cuenta1, @cuenta2"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">Reglas anti-copia / límites</label>
            <input
              value={antiCopy}
              onChange={(e) => setAntiCopy(e.target.value)}
              placeholder="Ej. No enseñar pantallas frontales completas antes del lanzamiento"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">
              URL carpeta raíz en Google Drive (opcional)
            </label>
            <input
              value={driveRootUrl}
              onChange={(e) => setDriveRootUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2.5 text-xs">
            <input
              type="checkbox"
              checked={useLivingMemory}
              onChange={(e) => setUseLivingMemory(e.target.checked)}
            />
            <span>
              <strong>Cruzar con Memoria Viva del Brain</strong> (ideal para canales personales/raw: usa tu
              estado y vivencias reales de la semana; ejecuta siempre en modo privado).
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton type="button" variant="ghost" disabled={saving} onClick={handleSafeClose}>
              Cancelar
            </ActionButton>
            <ActionButton type="submit" loading={saving}>
              Crear proyecto
            </ActionButton>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmitChannel} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">Nombre de la cuenta</label>
              <input
                required
                value={chName}
                onChange={(e) => setChName(e.target.value)}
                placeholder="Ej. Cuenta Personal IG/TikTok"
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">Handle</label>
              <input
                value={chHandle}
                onChange={(e) => setChHandle(e.target.value)}
                placeholder="@usuario"
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">Plataforma</label>
              <select
                value={chPlatform}
                onChange={(e) => setChPlatform(e.target.value as ContentPlatform)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
              >
                <option value="multi">TikTok + Instagram Reels</option>
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube (largo 16:9)</option>
                <option value="youtube_shorts">YouTube Shorts</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">Perfil de edición</label>
              <select
                value={chProfile}
                onChange={(e) => setChProfile(e.target.value as ContentEditProfile)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
              >
                <option value="short">Short 9:16 (cortes + B-roll + subtítulos)</option>
                <option value="raw">Raw 16:9 (cortes secos sin silencios)</option>
                <option value="promo">Promo / Demo producto</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">Rol de esta cuenta</label>
            <input
              value={chRole}
              onChange={(e) => setChRole(e.target.value)}
              placeholder="Ej. Alcance humano con proceso real y Collab hacia la cuenta oficial"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">Shorts / semana</label>
              <input
                type="number"
                min={0}
                max={14}
                value={chShorts}
                onChange={(e) => setChShorts(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">Vídeos largos / sem</label>
              <input
                type="number"
                min={0}
                max={7}
                value={chLongs}
                onChange={(e) => setChLongs(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
              />
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-medium text-fg-muted">Días preferidos</div>
            <div className="flex flex-wrap gap-1.5">
              {WEEK_DAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => toggleDay(d.key)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    chDays.includes(d.key)
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-border bg-bg text-fg-muted'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={chStoriesDaily}
              onChange={(e) => setChStoriesDaily(e.target.checked)}
            />
            <span>Incluir recordatorio diario de Story en Telegram (sin autopublicación API)</span>
          </label>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-muted">Reglas de voz (opcional)</label>
            <input
              value={chVoiceRules}
              onChange={(e) => setChVoiceRules(e.target.value)}
              placeholder="Ej. Cercano, directo, sin atacar competidores ni pedir follow al inicio"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <ActionButton type="button" variant="ghost" disabled={saving} onClick={handleSafeClose}>
              Cancelar
            </ActionButton>
            <ActionButton type="submit" loading={saving}>
              Añadir cuenta
            </ActionButton>
          </div>
        </form>
      )}
    </DialogModal>
  );
}
