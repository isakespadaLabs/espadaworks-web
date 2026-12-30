/**
 * @file BacklogBadges.tsx
 * @module backlog
 * @tags @tag:ui:component @tag:flow:backlog @tag:data:brain_backlog
 * @summary Insignias de estado, tipo y prioridad para las propuestas del Backlog de Decisiones.
 */
'use client';

import { StatusBadge } from '@/components/ui/StatusBadge';
import type { BacklogItemKind, BacklogItemStatus } from '@/lib/brain/brain.schemas';

const statusMap: Record<
  BacklogItemStatus,
  { label: string; tone: 'warning' | 'info' | 'success' | 'neutral' | 'danger' }
> = {
  proposed: { label: 'Por decidir', tone: 'warning' },
  approved: { label: 'Aprobada', tone: 'info' },
  in_progress: { label: 'En curso', tone: 'info' },
  pr_ready: { label: 'PR lista', tone: 'success' },
  in_testing: { label: 'En pruebas', tone: 'info' },
  done: { label: 'Hecha', tone: 'success' },
  dismissed: { label: 'Ignorada', tone: 'neutral' },
};

const kindMap: Record<
  BacklogItemKind,
  { label: string; tone: 'success' | 'info' | 'danger' | 'neutral' | 'warning' }
> = {
  new_skill_venom: { label: 'Skill Venom', tone: 'success' },
  improve_asset: { label: 'Mejora activo', tone: 'info' },
  new_product_idea: { label: 'Idea producto', tone: 'warning' },
  security_hardening: { label: 'Seguridad', tone: 'danger' },
  research: { label: 'Investigación', tone: 'neutral' },
  bug_app: { label: 'Bug App', tone: 'danger' },
  feature_app: { label: 'Idea App', tone: 'warning' },
  negocio: { label: 'Negocio', tone: 'info' },
};

export function BacklogStatusBadge({ status }: { status: BacklogItemStatus }) {
  const cfg = statusMap[status];
  return <StatusBadge tone={cfg.tone}>{cfg.label}</StatusBadge>;
}

export function BacklogKindBadge({ kind }: { kind: BacklogItemKind }) {
  const cfg = kindMap[kind];
  return <StatusBadge tone={cfg.tone}>{cfg.label}</StatusBadge>;
}

export function toSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}
