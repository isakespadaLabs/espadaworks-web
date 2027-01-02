/**
 * @file StudioShotRow.tsx
 * @module studio
 * @tags @tag:ui:component @tag:flow:studio @tag:data:studio
 * @summary Fila accionable de clip individual: duración, plano, qué decir y subida directa a Drive (se pone verde al subir).
 */
'use client';

import { Check, CheckCircle2, ExternalLink, RotateCcw, Upload, X } from 'lucide-react';
import { useRef } from 'react';
import type { StudioShotItem } from '@/lib/brain/studio.client';

const KIND_LABELS: Record<StudioShotItem['kind'], string> = {
  talking_head: 'A cámara',
  broll: 'B-roll',
  screen_peek: 'Micro-guiño',
  voiceover: 'Voz en off',
};

function safeHttpUrl(raw: string | null | undefined): string | null {
  const clean = (raw ?? '').trim();
  if (!clean) return null;
  try {
    const u = new URL(clean);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

function formatSizeMb(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1_048_576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

interface StudioShotRowProps {
  index: number;
  shot: StudioShotItem;
  sayText: string;
  driveConfigured: boolean;
  uploadProgress: number | null;
  disabled: boolean;
  onUploadFile: (shotId: string, file: File) => void;
  onToggleRecorded: (shotId: string) => void;
  onClearFile: (shotId: string) => void;
}

export function StudioShotRow({
  index,
  shot,
  sayText,
  driveConfigured,
  uploadProgress,
  disabled,
  onUploadFile,
  onToggleRecorded,
  onClearFile,
}: StudioShotRowProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isUploading = uploadProgress !== null;
  const hasFile = Boolean(shot.uploaded_file_id);
  const isDone = hasFile || shot.already_recorded;
  const fileLink = safeHttpUrl(shot.uploaded_file_url);
  const sizeLabel = formatSizeMb(shot.uploaded_file_size);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onUploadFile(shot.id, file);
  }

  return (
    <div
      className={`flex flex-col gap-2 rounded-lg border px-3 py-2.5 transition sm:flex-row sm:items-center sm:justify-between ${
        isDone
          ? 'border-emerald-500/45 bg-emerald-500/10'
          : 'border-border bg-bg hover:border-border/80'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <button
          type="button"
          disabled={disabled || isUploading}
          onClick={() => onToggleRecorded(shot.id)}
          aria-label={isDone ? 'Marcar pendiente' : 'Marcar grabado'}
          title={isDone ? 'Grabado / subido' : 'Marcar como grabado'}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-50 ${
            isDone
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : 'border-border bg-surface text-transparent hover:border-emerald-500/60'
          }`}
        >
          <Check className="h-3 w-3" />
        </button>

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-mono text-[11px] font-semibold text-fg-muted">
              {String(index + 1).padStart(2, '0')}
            </span>
            {shot.duration_hint && (
              <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] text-fg-muted">
                {shot.duration_hint}
              </span>
            )}
            <span className="rounded border border-border/70 bg-surface px-1.5 py-0.5 text-[10px] font-medium text-fg-muted">
              {KIND_LABELS[shot.kind]}
            </span>
            <span className={`font-semibold ${isDone ? 'text-emerald-700 dark:text-emerald-300' : 'text-fg'}`}>
              {shot.label}
            </span>
          </div>
          {sayText && (
            <p className="text-xs leading-snug text-fg-muted">
              {sayText}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,audio/*,image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {isUploading ? (
          <div className="flex min-w-[120px] flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-accent">
              <span>Subiendo…</span>
              <span className="font-mono">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div
                className="h-full bg-accent transition-all"
                style={{ width: `${Math.max(5, uploadProgress)}%` }}
              />
            </div>
          </div>
        ) : hasFile ? (
          <div className="flex items-center gap-1">
            {fileLink ? (
              <a
                href={fileLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-[180px] items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                title={shot.uploaded_file_name ?? 'Ver clip en Drive'}
              >
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{shot.uploaded_file_name || 'Clip subido'}</span>
                {sizeLabel && <span className="shrink-0 opacity-75">({sizeLabel})</span>}
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                {shot.uploaded_file_name || 'Subido'}
              </span>
            )}
            {driveConfigured && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Reemplazar clip"
                title="Reemplazar clip"
                className="rounded-md border border-border bg-surface p-1 text-fg-muted hover:text-fg disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={() => onClearFile(shot.id)}
              aria-label="Desvincular clip"
              title="Desvincular clip de esta fila"
              className="rounded-md border border-border bg-surface p-1 text-fg-muted hover:text-red-500 disabled:opacity-50"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          driveConfigured && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-fg hover:border-accent hover:bg-accent/10 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5 text-accent" />
              Subir clip
            </button>
          )
        )}
      </div>
    </div>
  );
}
