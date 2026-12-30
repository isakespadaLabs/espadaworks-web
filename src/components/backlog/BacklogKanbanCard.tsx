/**
 * @file BacklogKanbanCard.tsx
 * @module backlog
 * @tags @tag:ui:card @tag:flow:backlog @tag:data:brain_backlog
 * @summary Tarjeta compacta arrastrable para el tablero Kanban del Backlog de Decisiones.
 */
'use client';

import {
  ArrowRight,
  Check,
  GitPullRequest,
  GripVertical,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { DragEvent } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { BacklogItem, BacklogItemStatus } from '@/lib/brain/brain.schemas';
import { BacklogKindBadge, toSafeHttpUrl } from './BacklogBadges';
import { extractBacklogGovernance } from '@/lib/brain/governance.schemas';

interface BacklogKanbanCardProps {
  item: BacklogItem;
  assetName: string | null;
  moving: boolean;
  dragging: boolean;
  onDragStart: (e: DragEvent<HTMLDivElement>, item: BacklogItem) => void;
  onDragEnd: () => void;
  onOpenDetail: (item: BacklogItem) => void;
  onQuickMove: (item: BacklogItem, nextStatus: BacklogItemStatus) => void;
}

const NEXT_STATUS_ACTION: Partial<
  Record<BacklogItemStatus, { status: BacklogItemStatus; label: string }>
> = {
  proposed: { status: 'approved', label: 'Aprobar' },
  approved: { status: 'in_progress', label: 'En curso' },
  in_progress: { status: 'pr_ready', label: 'PR lista' },
  pr_ready: { status: 'in_testing', label: 'En pruebas' },
  in_testing: { status: 'done', label: 'Hecha' },
  dismissed: { status: 'proposed', label: 'Reabrir' },
};

const EFFORT_LABELS: Record<BacklogItem['effort_level'], string> = {
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
};

export function BacklogKanbanCard({
  item,
  assetName,
  moving,
  dragging,
  onDragStart,
  onDragEnd,
  onOpenDetail,
  onQuickMove,
}: BacklogKanbanCardProps) {
  const nextAction = NEXT_STATUS_ACTION[item.status];
  const hasSpec = item.venom_spec_md.trim().length > 0;
  const safePrUrl = toSafeHttpUrl(item.pr_url);
  const reportCount = item.report_count ?? 1;
  const showReports = item.source_type === 'app_feedback' || reportCount > 1;
  const appName = typeof item.app_metadata?.app_name === 'string' ? item.app_metadata.app_name : '';
  const isChangelogPublic = item.app_metadata?.changelog_is_public === true;
  const targetVersion =
    typeof item.app_metadata?.target_version === 'string' ? item.app_metadata.target_version.trim() : '';
  const gov = extractBacklogGovernance(item);

  return (
    <div
      draggable={!moving}
      onDragStart={(e) => onDragStart(e, item)}
      onDragEnd={onDragEnd}
      className={`group rounded-xl border border-border bg-surface p-3 shadow-sm transition ${
        moving ? 'pointer-events-none opacity-60' : 'cursor-grab active:cursor-grabbing hover:border-accent/50 hover:shadow'
      } ${dragging ? 'scale-[0.98] opacity-40 ring-2 ring-accent/40' : ''}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <BacklogKindBadge kind={item.kind} />
          {showReports && (
            <StatusBadge tone={reportCount >= 3 ? 'danger' : 'warning'}>
              👥 {reportCount}x
            </StatusBadge>
          )}
          <StatusBadge tone={item.priority_score >= 80 ? 'danger' : 'info'}>
            P{item.priority_score}
          </StatusBadge>
          {isChangelogPublic && (
            <StatusBadge tone={item.status === 'done' ? 'success' : 'warning'}>
              📣 {targetVersion || 'Changelog'}
            </StatusBadge>
          )}
          {gov.requiresCtoApproval && !gov.ctoApprovedAt && (
            <StatusBadge tone="danger">🔒 CTO</StatusBadge>
          )}
          {gov.requiresCtoApproval && gov.ctoApprovedAt && (
            <StatusBadge tone="success">✅ CTO</StatusBadge>
          )}
          {gov.hasDoubts && <StatusBadge tone="warning">❓ Duda IA</StatusBadge>}
          {gov.executionTarget === 'human_manual' && (
            <StatusBadge tone="neutral">👤 Manual</StatusBadge>
          )}
        </div>

        <span
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-fg-muted/50 transition group-hover:text-fg-muted"
          title="Arrastra para mover de columna"
        >
          {moving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
          ) : (
            <GripVertical className="h-3.5 w-3.5" />
          )}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-fg transition group-hover:text-accent">
          {item.title}
        </h3>
        {item.summary_md && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-muted">
            {item.summary_md}
          </p>
        )}
      </button>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-fg-muted">
          {assetName && (
            <span className="max-w-[115px] truncate rounded bg-surface-muted px-1.5 py-0.5 font-medium text-fg">
              {assetName}
            </span>
          )}
          {!assetName && appName && (
            <span className="max-w-[115px] truncate rounded bg-surface-muted px-1.5 py-0.5 font-medium text-fg">
              📱 {appName}
            </span>
          )}
          <span className="font-mono text-[10px]">{EFFORT_LABELS[item.effort_level]}</span>
          {hasSpec && (
            <span
              title="Comanda Venom preparada"
              className="inline-flex items-center text-amber-500 dark:text-amber-400"
            >
              <Sparkles className="h-3 w-3" />
            </span>
          )}
          {safePrUrl && (
            <a
              href={safePrUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-0.5 font-medium text-emerald-600 hover:underline dark:text-emerald-400"
              title="Abrir Pull Request"
            >
              <GitPullRequest className="h-3 w-3" />
              PR
            </a>
          )}
        </div>

        {nextAction && (
          <button
            type="button"
            disabled={moving}
            onClick={(e) => {
              e.stopPropagation();
              onQuickMove(item, nextAction.status);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-bg px-2 py-1 text-[11px] font-medium text-fg transition hover:border-accent/60 hover:bg-surface-muted disabled:opacity-50"
            title={`Mover a ${nextAction.label}`}
          >
            {nextAction.status === 'done' ? (
              <Check className="h-3 w-3 text-emerald-500" />
            ) : (
              <ArrowRight className="h-3 w-3 text-fg-muted" />
            )}
            <span>{nextAction.label}</span>
          </button>
        )}
      </div>
    </div>
  );
}
