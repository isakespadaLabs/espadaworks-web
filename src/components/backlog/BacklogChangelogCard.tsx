/**
 * @file BacklogChangelogCard.tsx
 * @module backlog
 * @tags @tag:ui:card @tag:flow:backlog @tag:data:brain_backlog
 * @summary Panel desplegable para configurar el Changelog público de una tarea y traducirlo a 5 idiomas a 0 €.
 */
'use client';

import { ChevronDown, ChevronUp, Globe, Languages, Megaphone, Save } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { brainApi } from '@/lib/brain/brain.client';
import type { BacklogItem } from '@/lib/brain/brain.schemas';
import {
  CHANGELOG_LANGS,
  extractBacklogChangelogMeta,
  type ChangelogLang,
} from '@/lib/brain/changelog.schemas';

interface BacklogChangelogCardProps {
  item: BacklogItem;
  externalBusy?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onUpdated: (item: BacklogItem, notice?: string) => void;
}

const LANG_LABELS: Record<ChangelogLang, string> = {
  es: 'ES',
  en: 'EN',
  de: 'DE',
  pt: 'PT',
  ja: 'JA',
};

export function BacklogChangelogCard({
  item,
  externalBusy = false,
  onBusyChange,
  onUpdated,
}: BacklogChangelogCardProps) {
  const meta = extractBacklogChangelogMeta(item);
  const [open, setOpen] = useState(false);
  const [isPublic, setIsPublic] = useState(meta.isPublic);
  const [versionDraft, setVersionDraft] = useState(meta.targetVersion);
  const [titleDraft, setTitleDraft] = useState(meta.title);
  const [descDraft, setDescDraft] = useState(meta.description);
  const [previewLang, setPreviewLang] = useState<ChangelogLang | null>(null);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirtyRef = useRef(false);
  const isLocked = saving || translating || externalBusy;

  useEffect(() => {
    if (!dirtyRef.current) {
      setIsPublic(meta.isPublic);
      setVersionDraft(meta.targetVersion);
      setTitleDraft(meta.title);
      setDescDraft(meta.description);
    }
  }, [meta.isPublic, meta.targetVersion, meta.title, meta.description]);

  useEffect(() => {
    onBusyChange?.(saving || translating);
  }, [saving, translating, onBusyChange]);

  useEffect(() => () => onBusyChange?.(false), [onBusyChange]);

  const hasAllTargets = (['en', 'de', 'pt', 'ja'] as const).every((l) =>
    meta.translatedLangs.includes(l),
  );

  async function persistDraft(): Promise<BacklogItem> {
    const res = await brainApi.updateBacklogItem(item.id, {
      changelog: {
        is_public: isPublic,
        target_version: versionDraft.trim() || null,
        title: titleDraft.trim() || null,
        description: descDraft.trim() || null,
      },
    });
    dirtyRef.current = false;
    return res.item;
  }

  async function handleSave() {
    if (isLocked) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await persistDraft();
      onUpdated(updated, 'Configuración de Changelog público guardada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando Changelog');
    } finally {
      setSaving(false);
    }
  }

  async function handleTranslate(force: boolean) {
    if (isLocked) return;
    setTranslating(true);
    setError(null);
    try {
      if (dirtyRef.current) {
        const saved = await persistDraft();
        onUpdated(saved);
      }
      const res = await brainApi.translateBacklogChangelog(item.id, { force });
      onUpdated(
        res.item,
        res.translated
          ? `Traducido a 5 idiomas (0 € · ${res.model ?? res.provider ?? 'LLM'}).`
          : 'Los 5 idiomas ya están actualizados con este texto.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error traduciendo Changelog');
    } finally {
      setTranslating(false);
    }
  }

  const activePreview = previewLang ? meta.i18n?.[previewLang] : null;

  return (
    <div className="rounded-xl border border-border bg-surface-muted/30 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Megaphone className="h-3.5 w-3.5 text-accent" />
          <span className="text-xs font-semibold uppercase tracking-wider text-fg">
            Changelog Público
          </span>
          {meta.isPublic ? (
            item.status === 'done' ? (
              <StatusBadge tone="success">
                Publicado{meta.targetVersion ? ` · ${meta.targetVersion}` : ''}
              </StatusBadge>
            ) : (
              <StatusBadge tone="warning">
                Preparado{meta.targetVersion ? ` · ${meta.targetVersion}` : ''}
              </StatusBadge>
            )
          ) : (
            <StatusBadge tone="neutral">Oculto</StatusBadge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1">
            {CHANGELOG_LANGS.map((lang) => {
              const ready = meta.translatedLangs.includes(lang);
              return (
                <span
                  key={lang}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                    ready
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-surface text-fg-muted/60'
                  }`}
                >
                  {LANG_LABELS[lang]}
                </span>
              );
            })}
          </div>
          {open ? (
            <ChevronUp className="h-4 w-4 text-fg-muted" />
          ) : (
            <ChevronDown className="h-4 w-4 text-fg-muted" />
          )}
        </div>
      </button>

      {open && (
        <div className="mt-3 space-y-3 border-t border-border/70 pt-3">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2 text-xs text-fg">
            <input
              type="checkbox"
              checked={isPublic}
              disabled={isLocked}
              onChange={(e) => {
                dirtyRef.current = true;
                setIsPublic(e.target.checked);
              }}
              className="mt-0.5 rounded border-border"
            />
            <span>
              <span className="font-semibold">Publicar en el Changelog público</span>
              <span className="block text-[11px] text-fg-muted">
                Solo aparece en <code className="font-mono">/api/v1/changelog/public</code> cuando
                la tarea está en columna <strong>Hechas</strong>. Nunca expone notas internas ni
                comandas Venom.
              </span>
            </span>
          </label>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-[11px] font-medium text-fg-muted">
                Versión objetivo
              </label>
              <input
                type="text"
                value={versionDraft}
                disabled={isLocked}
                maxLength={40}
                placeholder="v1.0.3"
                onChange={(e) => {
                  dirtyRef.current = true;
                  setVersionDraft(e.target.value);
                }}
                className="w-full rounded-lg border border-border bg-bg px-3 py-1.5 font-mono text-xs"
              />
            </div>

            <div className="sm:col-span-8">
              <label className="mb-1 block text-[11px] font-medium text-fg-muted">
                Título público (ES · opcional, por defecto usa el título de la tarea)
              </label>
              <input
                type="text"
                value={titleDraft}
                disabled={isLocked}
                maxLength={240}
                placeholder={item.title}
                onChange={(e) => {
                  dirtyRef.current = true;
                  setTitleDraft(e.target.value);
                }}
                className="w-full rounded-lg border border-border bg-bg px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-fg-muted">
              Descripción pública para usuarios (ES · opcional)
            </label>
            <textarea
              rows={3}
              value={descDraft}
              disabled={isLocked}
              maxLength={4000}
              placeholder="Resumen limpio visible en web y app (si queda vacío usa el resumen de la tarea)..."
              onChange={(e) => {
                dirtyRef.current = true;
                setDescDraft(e.target.value);
              }}
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs leading-relaxed"
            />
          </div>

          {meta.translatedLangs.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-border/70 bg-surface p-2.5">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-fg-muted">
                <Globe className="h-3.5 w-3.5" />
                <span>Vista previa por idioma:</span>
                {meta.translatedLangs.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setPreviewLang((cur) => (cur === lang ? null : lang))}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                      previewLang === lang
                        ? 'bg-accent text-accent-fg'
                        : 'border border-border bg-bg text-fg hover:border-accent/60'
                    }`}
                  >
                    {LANG_LABELS[lang]}
                  </button>
                ))}
              </div>
              {activePreview && (
                <div className="rounded-md bg-surface-muted/50 p-2 text-xs">
                  <div className="font-semibold text-fg">{activePreview.title}</div>
                  {activePreview.description && (
                    <p className="mt-0.5 text-fg-muted">{activePreview.description}</p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <ActionButton
              variant="secondary"
              loading={translating}
              disabled={isLocked}
              onClick={() => void handleTranslate(hasAllTargets)}
            >
              <Languages className="h-3.5 w-3.5" />
              {hasAllTargets ? 'Retraducir 5 idiomas (0 €)' : 'Traducir 5 idiomas (0 €)'}
            </ActionButton>

            <ActionButton
              variant="primary"
              loading={saving}
              disabled={isLocked}
              onClick={() => void handleSave()}
            >
              <Save className="h-3.5 w-3.5" />
              Guardar Changelog
            </ActionButton>
          </div>
        </div>
      )}
    </div>
  );
}
