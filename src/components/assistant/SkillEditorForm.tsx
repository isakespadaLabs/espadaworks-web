/**
 * @file SkillEditorForm.tsx
 * @module assistant
 * @tags @tag:ui:form @tag:flow:brain-skills @tag:data:brain_skills
 * @summary Formulario para crear o editar una skill declarativa en Markdown con control de sensibilidad y HITL.
 */
'use client';

import { Lock, Save, ShieldAlert, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import {
  skillsApi,
  type BrainSkill,
  type BrainSkillSensitivity,
} from '@/lib/brain/skills.client';

interface SkillEditorFormProps {
  editing: BrainSkill | null;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}

export function SkillEditorForm({ editing, onCancel, onSaved }: SkillEditorFormProps) {
  const [name, setName] = useState(editing?.name ?? '');
  const [slug, setSlug] = useState(editing?.slug ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [triggerHint, setTriggerHint] = useState(editing?.trigger_hint ?? '');
  const [instructionsMd, setInstructionsMd] = useState(editing?.instructions_md ?? '');
  const [allowedToolsText, setAllowedToolsText] = useState(
    (editing?.allowed_tools ?? []).join(', '),
  );
  const [sensitivity, setSensitivity] = useState<BrainSkillSensitivity>(
    editing?.sensitivity ?? 'public_safe',
  );
  const [requiresApproval, setRequiresApproval] = useState(editing?.requires_approval ?? false);
  const [isActive, setIsActive] = useState(editing?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanInstructions = instructionsMd.trim();
    const cleanSlug = slug
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
      .replace(/-+$/g, '');

    if (cleanName.length < 2) {
      setError('El nombre debe tener al menos 2 caracteres reales.');
      return;
    }
    if (cleanInstructions.length < 10 || cleanInstructions.length > 16_000) {
      setError('Las instrucciones Markdown deben tener entre 10 y 16.000 caracteres.');
      return;
    }
    if (!editing && slug.trim() && cleanSlug.length < 2) {
      setError('El slug debe tener al menos 2 letras/números válidos (o déjalo vacío).');
      return;
    }

    const allowedTools = allowedToolsText
      .split(',')
      .map((s) => s.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 30);

    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const updated = await skillsApi.update(editing.id, {
          name: cleanName,
          description: description.trim(),
          trigger_hint: triggerHint.trim(),
          instructions_md: cleanInstructions,
          allowed_tools: allowedTools,
          sensitivity,
          requires_approval: requiresApproval,
          is_active: isActive,
        });
        await onSaved(`Skill "${updated.name}" actualizada.`);
      } else {
        const created = await skillsApi.create({
          ...(cleanSlug ? { slug: cleanSlug } : {}),
          name: cleanName,
          description: description.trim(),
          trigger_hint: triggerHint.trim(),
          instructions_md: cleanInstructions,
          allowed_tools: allowedTools,
          sensitivity,
          requires_approval: requiresApproval,
          is_active: isActive,
        });
        await onSaved(`Skill "${created.name}" (${created.slug}) creada y lista.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la skill');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-3 rounded-lg border border-accent/40 bg-bg p-3 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">
            {editing ? `Editar skill · ${editing.slug}` : 'Nueva skill declarativa'}
          </h3>
          <p className="text-[11px] text-fg-muted">
            Solo procedimientos en Markdown (cuándo aplicarla y pasos). Jamás incluyas contraseñas ni API keys: usa <code>{'{{NOMBRE_VARIABLE}}'}</code> para referenciar variables.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded p-1 text-fg-muted hover:text-fg"
          aria-label="Cerrar formulario"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-1.5 rounded border border-red-500/30 bg-red-500/10 px-2.5 py-2 text-red-500">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="font-medium text-fg-muted">Nombre *</span>
          <input
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Triaje semanal de leads comerciales"
            className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none focus:border-accent"
          />
        </label>

        <label className="space-y-1">
          <span className="font-medium text-fg-muted">
            Slug {editing ? '(fijo)' : '(opcional, auto desde nombre)'}
          </span>
          <input
            disabled={Boolean(editing)}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="triaje-semanal-leads"
            className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-fg outline-none focus:border-accent disabled:opacity-60"
          />
        </label>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="font-medium text-fg-muted">Descripción breve</span>
          <input
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Qué resuelve esta skill en 1 frase"
            className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none focus:border-accent"
          />
        </label>

        <label className="space-y-1">
          <span className="font-medium text-fg-muted">Cuándo se activa (trigger)</span>
          <input
            maxLength={300}
            value={triggerHint}
            onChange={(e) => setTriggerHint(e.target.value)}
            placeholder="Ej. Cuando entre un correo de cliente o pida revisión comercial"
            className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none focus:border-accent"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="font-medium text-fg-muted">Instrucciones paso a paso (Markdown) *</span>
        <textarea
          required
          minLength={10}
          rows={6}
          value={instructionsMd}
          onChange={(e) => setInstructionsMd(e.target.value)}
          placeholder={'1. Revisa los datos de entrada...\n2. Comprueba criterios clave...\n3. Propón acciones concretas antes de ejecutar.'}
          className="w-full rounded-lg border border-border bg-surface p-2.5 font-mono text-xs text-fg outline-none focus:border-accent"
        />
      </label>

      <label className="block space-y-1">
        <span className="font-medium text-fg-muted">
          Herramientas recomendadas (opcional, separadas por comas)
        </span>
        <input
          value={allowedToolsText}
          onChange={(e) => setAllowedToolsText(e.target.value)}
          placeholder="query_workspace_state, create_backlog_item, inspect_mailboxes"
          className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-fg outline-none focus:border-accent"
        />
      </label>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={sensitivity === 'private_only'}
            onChange={(e) => setSensitivity(e.target.checked ? 'private_only' : 'public_safe')}
          />
          <Lock className="h-3.5 w-3.5 text-amber-500" />
          <span>Privada (`private_only`: bloqueada en modelos gratis y fuera de packs públicos)</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={requiresApproval}
            onChange={(e) => setRequiresApproval(e.target.checked)}
          />
          <span>Requiere confirmación HITL</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Activa</span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <ActionButton type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </ActionButton>
        <ActionButton type="submit" loading={saving}>
          <Save className="h-3.5 w-3.5" />
          {editing ? 'Guardar cambios' : 'Crear skill'}
        </ActionButton>
      </div>
    </form>
  );
}
