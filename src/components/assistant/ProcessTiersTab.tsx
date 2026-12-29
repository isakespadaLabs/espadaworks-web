/**
 * @file ProcessTiersTab.tsx
 * @module assistant
 * @tags @tag:ui:component @tag:flow:living-brain @tag:data:assistant
 * @summary Pestaña visual en /brain/assistant para gestionar los Tiers dinámicos (C/B/A) por proceso del Brain y por rol de Venom.
 */
'use client';

import { Cpu, Lock, Sliders } from 'lucide-react';
import type { ProcessTierConfig } from '@/lib/brain/living-brain.client';

export type EditableBrainTier = 'C' | 'B' | 'A';

interface ProcessTiersTabProps {
  tiers: ProcessTierConfig[];
  busyKey: string | null;
  onChangeTier: (processKey: string, label: string, tier: EditableBrainTier) => void;
}

const TIER_CHOICES: Array<{
  id: EditableBrainTier;
  label: string;
  hint: string;
}> = [
  { id: 'C', label: 'Tier C', hint: 'Económico · Gemini Helium / gratis primero' },
  { id: 'B', label: 'Tier B', hint: 'Pro · Claude Sonnet 5.6 / Gemini 4 Neon' },
  { id: 'A', label: 'Tier A', hint: 'Hardcore · Claude Opus 5.6 / Gemini 4 Carbon' },
];

export function ProcessTiersTab({ tiers, busyKey, onChangeTier }: ProcessTiersTabProps) {
  const brainTiers = tiers.filter((t) => !t.process_key.startsWith('venom.'));
  const venomTiers = tiers.filter((t) => t.process_key.startsWith('venom.'));

  function renderTierCard(item: ProcessTierConfig, showLockedS: boolean) {
    const isBusy = busyKey === `tier:${item.process_key}`;
    const anyTierBusy = Boolean(busyKey?.startsWith('tier:'));
    return (
      <div
        key={item.process_key}
        className="flex flex-col justify-between gap-2.5 rounded-lg border border-border bg-bg p-3"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-fg">{item.label}</span>
            <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
              {item.process_key}
            </span>
          </div>
          {item.description && (
            <p className="text-[11px] leading-relaxed text-fg-muted">{item.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className={`grid ${showLockedS ? 'grid-cols-4' : 'grid-cols-3'} gap-1 rounded-lg border border-border bg-surface p-0.5`}
          >
            {TIER_CHOICES.map((choice) => {
              const active = item.default_tier === choice.id;
              const activeClass =
                choice.id === 'A'
                  ? 'bg-amber-500/20 font-semibold text-amber-300 ring-1 ring-amber-400/40'
                  : 'bg-accent font-semibold text-accent-fg';
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={anyTierBusy || active}
                  title={choice.hint}
                  onClick={() => onChangeTier(item.process_key, item.label, choice.id)}
                  className={`rounded-md px-2 py-1 text-[11px] transition ${
                    active ? activeClass : 'text-fg-muted hover:text-fg'
                  } disabled:cursor-default ${anyTierBusy && !active ? 'opacity-40' : ''}`}
                >
                  {choice.label}
                </button>
              );
            })}
            {showLockedS && (
              <button
                type="button"
                disabled
                title="Tier S delega la ejecución a Venom (La Churrería) vía MCP"
                className="inline-flex cursor-not-allowed items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[10px] text-fg-muted/50"
              >
                <Lock className="h-2.5 w-2.5" />S
              </button>
            )}
          </div>

          <span className="font-mono text-[10px] text-fg-muted">
            {isBusy ? 'guardando…' : `por ${item.updated_by}`}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
        <p className="inline-flex items-center gap-1.5">
          <Sliders className="h-3.5 w-3.5 text-accent" />
          Tier por defecto de cada proceso (también editable por Telegram o sobrescribible por turno con{' '}
          <code>/tier-c</code>, <code>/pro</code> o <code>/hardcore</code>).
        </p>
        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-bg px-2 py-0.5 text-[10px] text-fg-muted">
          <Lock className="h-3 w-3" />
          Tier S · delegación a Venom MCP
        </span>
      </div>

      {tiers.length === 0 ? (
        <p className="text-xs text-fg-muted">
          No se pudieron cargar los tiers de proceso. Comprueba que la migración esté aplicada.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2.5 md:grid-cols-2">
            {brainTiers.map((item) => renderTierCard(item, true))}
          </div>

          {venomTiers.length > 0 && (
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <Cpu className="h-3.5 w-3.5 text-accent" />
                  Fábrica de Código Venom (sincronizado automáticamente vía MCP)
                </span>
                <span className="text-[11px] text-fg-muted">
                  Tareas <code>low</code> y satélites bajan solos a Tier C · <code>ts_healer</code> escala R1→R2
                </span>
              </div>
              <div className="grid gap-2.5 md:grid-cols-3">
                {venomTiers.map((item) => renderTierCard(item, false))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
