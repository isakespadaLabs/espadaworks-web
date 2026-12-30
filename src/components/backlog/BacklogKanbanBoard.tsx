/**
 * @file BacklogKanbanBoard.tsx
 * @module backlog
 * @tags @tag:ui:component @tag:flow:backlog @tag:data:brain_backlog
 * @summary Tablero Kanban de 6 columnas (+ columna opcional Ignoradas a la derecha) con drag-and-drop y scroll por columna.
 */
'use client';

import { useEffect, useMemo, useState, type DragEvent } from 'react';
import type { BacklogItem, BacklogItemStatus } from '@/lib/brain/brain.schemas';
import { BacklogKanbanCard } from './BacklogKanbanCard';

const KANBAN_DRAG_MIME = 'application/x-espadaworks-backlog-id';

export interface KanbanColumnDef {
  status: BacklogItemStatus;
  label: string;
  dotClass: string;
  emptyHint: string;
}

export const KANBAN_COLUMNS: KanbanColumnDef[] = [
  {
    status: 'proposed',
    label: 'Por decidir',
    dotClass: 'bg-amber-500',
    emptyHint: 'Sin propuestas pendientes',
  },
  {
    status: 'approved',
    label: 'Aprobadas',
    dotClass: 'bg-sky-500',
    emptyHint: 'Arrastra aquí las aprobadas',
  },
  {
    status: 'in_progress',
    label: 'En curso',
    dotClass: 'bg-violet-500',
    emptyHint: 'Ninguna en marcha',
  },
  {
    status: 'pr_ready',
    label: 'PR lista',
    dotClass: 'bg-teal-500',
    emptyHint: 'Sin PRs pendientes de revisión',
  },
  {
    status: 'in_testing',
    label: 'En pruebas',
    dotClass: 'bg-cyan-500',
    emptyHint: 'Sin tareas mergeadas en pruebas',
  },
  {
    status: 'done',
    label: 'Hechas',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    emptyHint: 'Aún sin tareas cerradas',
  },
];

export const DISMISSED_KANBAN_COLUMN: KanbanColumnDef = {
  status: 'dismissed',
  label: 'Ignoradas',
  dotClass: 'bg-fg-muted/50',
  emptyHint: 'Sin tareas ignoradas',
};

interface BacklogKanbanBoardProps {
  items: BacklogItem[];
  assetNameById: Map<string, string>;
  movingIds: ReadonlySet<string>;
  showDismissed: boolean;
  onMoveStatus: (item: BacklogItem, targetStatus: BacklogItemStatus) => Promise<void>;
  onOpenDetail: (item: BacklogItem) => void;
}

function compareKanbanItems(a: BacklogItem, b: BacklogItem): number {
  if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
  const repA = a.report_count ?? 1;
  const repB = b.report_count ?? 1;
  if (repB !== repA) return repB - repA;
  return b.updated_at.localeCompare(a.updated_at);
}

export function BacklogKanbanBoard({
  items,
  assetNameById,
  movingIds,
  showDismissed,
  onMoveStatus,
  onOpenDetail,
}: BacklogKanbanBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<BacklogItemStatus | null>(null);

  const grouped = useMemo(() => {
    const map: Record<BacklogItemStatus, BacklogItem[]> = {
      proposed: [],
      approved: [],
      in_progress: [],
      pr_ready: [],
      in_testing: [],
      done: [],
      dismissed: [],
    };
    for (const item of items) {
      map[item.status].push(item);
    }
    for (const status of Object.keys(map) as BacklogItemStatus[]) {
      map[status].sort(compareKanbanItems);
    }
    return map;
  }, [items]);

  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  useEffect(() => {
    if (draggedId && !itemById.has(draggedId)) {
      setDraggedId(null);
      setDragOverStatus(null);
    }
  }, [draggedId, itemById]);

  useEffect(() => {
    if (!draggedId) return;
    function clearDragState() {
      setDraggedId(null);
      setDragOverStatus(null);
    }
    window.addEventListener('dragend', clearDragState);
    return () => window.removeEventListener('dragend', clearDragState);
  }, [draggedId]);

  function isKanbanCardDrag(e: DragEvent<HTMLDivElement>): boolean {
    if (draggedId !== null) return true;
    return Array.from(e.dataTransfer.types).includes(KANBAN_DRAG_MIME);
  }

  function handleDragStart(e: DragEvent<HTMLDivElement>, item: BacklogItem) {
    setDraggedId(item.id);
    e.dataTransfer.setData(KANBAN_DRAG_MIME, item.id);
    e.dataTransfer.setData('text/plain', item.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverStatus(null);
  }

  function handleColumnDragOver(e: DragEvent<HTMLDivElement>, status: BacklogItemStatus) {
    if (!isKanbanCardDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  }

  function handleColumnDragLeave(e: DragEvent<HTMLDivElement>, status: BacklogItemStatus) {
    const related = e.relatedTarget as Node | null;
    if (related && e.currentTarget.contains(related)) return;
    if (dragOverStatus === status) {
      setDragOverStatus(null);
    }
  }

  function handleColumnDrop(e: DragEvent<HTMLDivElement>, targetStatus: BacklogItemStatus) {
    if (!isKanbanCardDrag(e)) return;
    e.preventDefault();
    const id = e.dataTransfer.getData(KANBAN_DRAG_MIME) || draggedId;
    setDraggedId(null);
    setDragOverStatus(null);
    if (!id) return;
    const item = itemById.get(id);
    if (!item || item.status === targetStatus || movingIds.has(item.id)) return;
    void onMoveStatus(item, targetStatus);
  }

  const visibleColumns = showDismissed
    ? [...KANBAN_COLUMNS, DISMISSED_KANBAN_COLUMN]
    : KANBAN_COLUMNS;

  return (
    <div className="overflow-x-auto pb-2">
      <div
        className={`grid gap-3 ${
          showDismissed ? 'min-w-[1560px] grid-cols-7' : 'min-w-[1340px] grid-cols-6'
        }`}
      >
        {visibleColumns.map((col) => {
          const colItems = grouped[col.status];
          const isDropTarget = dragOverStatus === col.status;
          const isDismissedCol = col.status === 'dismissed';
          return (
            <div
              key={col.status}
              onDragOver={(e) => handleColumnDragOver(e, col.status)}
              onDragLeave={(e) => handleColumnDragLeave(e, col.status)}
              onDrop={(e) => handleColumnDrop(e, col.status)}
              className={`flex min-h-[420px] flex-col rounded-xl border p-2.5 transition ${
                isDropTarget
                  ? 'border-accent bg-accent/5 ring-2 ring-accent/40'
                  : isDismissedCol
                    ? 'border-border/80 bg-surface-muted/25'
                    : 'border-border bg-surface-muted/40'
              }`}
            >
              <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${col.dotClass}`} aria-hidden="true" />
                  <h2
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      isDismissedCol ? 'text-fg-muted' : 'text-fg'
                    }`}
                  >
                    {col.label}
                  </h2>
                </div>
                <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-fg-muted">
                  {colItems.length}
                </span>
              </div>

              <div className="flex max-h-[72vh] flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
                {colItems.length === 0 ? (
                  <div
                    className={`flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-8 text-center text-xs text-fg-muted/70 ${
                      isDropTarget ? 'border-accent/60 text-accent' : 'border-border/70'
                    }`}
                  >
                    {isDropTarget ? `Soltar en ${col.label}` : col.emptyHint}
                  </div>
                ) : (
                  colItems.map((item) => (
                    <BacklogKanbanCard
                      key={item.id}
                      item={item}
                      assetName={item.asset_id ? (assetNameById.get(item.asset_id) ?? null) : null}
                      moving={movingIds.has(item.id)}
                      dragging={draggedId === item.id}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                      onOpenDetail={onOpenDetail}
                      onQuickMove={(target, nextStatus) => void onMoveStatus(target, nextStatus)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
