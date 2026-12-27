/**
 * @file SkillsTab.tsx
 * @module assistant
 * @tags @tag:ui:component @tag:flow:brain-skills @tag:data:brain_skills
 * @summary Pestaña de gestión de Skills Declarativas (brain_skills) en /brain/assistant con filtros, edición e importar/exportar Packs JSON.
 */
'use client';

import {
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Lock,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { skillsApi, type BrainSkill } from '@/lib/brain/skills.client';
import { SkillEditorForm } from './SkillEditorForm';

interface SkillsTabProps {
  skills: BrainSkill[];
  loadError: string | null;
  onChanged: (notice: string) => Promise<void>;
  onError: (msg: string) => void;
}

type SkillFilter = 'all' | 'active' | 'official' | 'local' | 'private';

function originBadge(origin: BrainSkill['origin']): { label: string; tone: 'info' | 'neutral' | 'success' } {
  if (origin === 'official_pack') return { label: 'Pack Oficial', tone: 'info' };
  if (origin === 'brain_proposed') return { label: 'Propuesta Brain', tone: 'success' };
  return { label: 'Propia', tone: 'neutral' };
}

export function SkillsTab({ skills, loadError, onChanged, onError }: SkillsTabProps) {
  const [filter, setFilter] = useState<SkillFilter>('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BrainSkill | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [overwriteOnImport, setOverwriteOnImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const publicSkillsCount = skills.filter((s) => s.sensitivity === 'public_safe').length;

  const visible = skills.filter((s) => {
    if (filter === 'active') return s.is_active;
    if (filter === 'official') return s.origin === 'official_pack';
    if (filter === 'local') return s.origin !== 'official_pack';
    if (filter === 'private') return s.sensitivity === 'private_only';
    return true;
  });

  async function handleToggleActive(skill: BrainSkill) {
    setBusyId(skill.id);
    try {
      await skillsApi.update(skill.id, { is_active: !skill.is_active });
      await onChanged(`Skill "${skill.name}" ${skill.is_active ? 'pausada' : 'activada'}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo actualizar la skill');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(skill: BrainSkill) {
    if (!window.confirm(`¿Eliminar definitivamente la skill "${skill.name}" (${skill.slug})?`)) {
      return;
    }
    setBusyId(skill.id);
    try {
      await skillsApi.remove(skill.id);
      await onChanged(`Skill "${skill.name}" eliminada.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo eliminar la skill');
    } finally {
      setBusyId(null);
    }
  }

  async function handleExportPack() {
    setExporting(true);
    try {
      const pack = await skillsApi.exportPack(false);
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `espadaworks-skills-pack-${pack.exportedAt.slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      const excl =
        pack.excludedPrivateCount > 0
          ? ` (${pack.excludedPrivateCount} privada(s) excluidas por seguridad)`
          : '';
      await onChanged(`Pack JSON exportado con ${pack.exportedCount} skill(s) públicas${excl}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo exportar el pack de skills');
    } finally {
      setExporting(false);
    }
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { skills?: unknown }).skills)) {
        throw new Error('El archivo JSON debe contener un array "skills".');
      }
      const rawObj = parsed as {
        packKey?: string | null;
        pack_key?: string | null;
        packVersion?: string | null;
        pack_version?: string | null;
        skills: unknown[];
      };
      if (rawObj.skills.length === 0) {
        throw new Error('El archivo JSON no contiene ninguna skill para importar.');
      }
      // Nunca confiar en `mode: "official_pack"` desde un JSON subido por usuario
      const res = await skillsApi.importPack({
        mode: 'local_import',
        pack_key: rawObj.pack_key ?? rawObj.packKey ?? null,
        pack_version: rawObj.pack_version ?? rawObj.packVersion ?? null,
        overwrite_existing: overwriteOnImport,
        skills: rawObj.skills,
      });
      const warnSuffix = res.warnings.length > 0 ? ` · ${res.warnings[0]}` : '';
      await onChanged(
        `Importación completada: ${res.imported} nuevas, ${res.updated} actualizadas, ${res.skipped} omitidas${warnSuffix}.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo importar el pack JSON');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ['all', `Todas (${skills.length})`],
              ['active', 'Activas'],
              ['official', 'Oficiales'],
              ['local', 'Propias / Brain'],
              ['private', 'Privadas'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                filter === key
                  ? 'bg-accent/15 text-accent'
                  : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImportFile(e)}
          />
          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-fg-muted">
            <input
              type="checkbox"
              checked={overwriteOnImport}
              onChange={(e) => setOverwriteOnImport(e.target.checked)}
            />
            <span>Sobrescribir</span>
          </label>
          <ActionButton
            variant="secondary"
            loading={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Importar Pack
          </ActionButton>
          <ActionButton
            variant="secondary"
            loading={exporting}
            disabled={publicSkillsCount === 0}
            title={
              publicSkillsCount === 0
                ? 'No hay skills públicas (public_safe) para exportar'
                : 'Exportar skills públicas en JSON'
            }
            onClick={() => void handleExportPack()}
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Pack
          </ActionButton>
          <ActionButton
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva skill
          </ActionButton>
        </div>
      </div>

      {loadError && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          {loadError}
        </div>
      )}

      {showForm && (
        <SkillEditorForm
          key={editing?.id ?? 'new'}
          editing={editing}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={async (msg) => {
            setShowForm(false);
            setEditing(null);
            await onChanged(msg);
          }}
        />
      )}

      {visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-fg-muted">
          <Sparkles className="mx-auto mb-1.5 h-4 w-4 opacity-70" />
          No hay skills en esta vista todavía. Crea una aquí o dile al Brain en Telegram/Chat:{' '}
          <em>&ldquo;guarda una skill para…&rdquo;</em> y apruébala en 1 clic.
        </div>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border">
          {visible.map((skill) => {
            const origin = originBadge(skill.origin);
            const expanded = expandedId === skill.id;
            return (
              <div key={skill.id} className="space-y-2 px-3 py-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-fg">{skill.name}</span>
                      <code className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-fg-muted">
                        {skill.slug}
                      </code>
                      <StatusBadge tone={origin.tone}>{origin.label}</StatusBadge>
                      <StatusBadge tone={skill.is_active ? 'success' : 'neutral'}>
                        {skill.is_active ? 'Activa' : 'Pausada'}
                      </StatusBadge>
                      {skill.sensitivity === 'private_only' && (
                        <StatusBadge tone="warning">
                          <Lock className="h-3 w-3" />
                          Privada
                        </StatusBadge>
                      )}
                      {skill.requires_approval && <StatusBadge tone="info">HITL</StatusBadge>}
                      {skill.usage_count > 0 && (
                        <span className="text-[11px] text-fg-muted">· {skill.usage_count} uso(s)</span>
                      )}
                    </div>
                    {skill.description && <p className="text-fg-muted">{skill.description}</p>}
                    {skill.trigger_hint && (
                      <p className="text-[11px] text-fg-muted">
                        <strong className="text-fg">Cuándo:</strong> {skill.trigger_hint}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : skill.id)}
                      className="rounded border border-border px-2 py-1 text-[11px] text-fg-muted hover:text-fg"
                    >
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === skill.id}
                      onClick={() => void handleToggleActive(skill)}
                      title={skill.is_active ? 'Pausar skill' : 'Activar skill'}
                      className="rounded border border-border px-2 py-1 text-fg-muted hover:text-fg disabled:opacity-50"
                    >
                      {skill.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === skill.id}
                      onClick={() => {
                        setEditing(skill);
                        setShowForm(true);
                      }}
                      title="Editar skill"
                      className="rounded border border-border px-2 py-1 text-fg-muted hover:text-fg disabled:opacity-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === skill.id}
                      onClick={() => void handleDelete(skill)}
                      title="Eliminar skill"
                      className="rounded border border-border px-2 py-1 text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-bg p-2.5 font-mono text-[11px] text-fg">
                    {skill.instructions_md}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
