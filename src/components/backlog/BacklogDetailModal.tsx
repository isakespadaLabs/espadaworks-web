/**
 * @file BacklogDetailModal.tsx
 * @module backlog
 * @tags @tag:ui:modal @tag:flow:backlog @tag:data:brain_backlog
 * @summary Modal de detalle completo de una tarjeta Kanban (cambio rápido de columna, Comanda Venom, descarte y edición).
 */
'use client';

import { useEffect, useState } from 'react';
import { DialogModal } from '@/components/ui/DialogModal';
import type { BacklogItem, BacklogItemStatus } from '@/lib/brain/brain.schemas';
import { BacklogItemCard } from './BacklogItemCard';
import { DISMISSED_KANBAN_COLUMN, KANBAN_COLUMNS } from './BacklogKanbanBoard';

interface BacklogDetailModalProps {
  item: BacklogItem | null;
  assetName: string | null;
  isCto?: boolean;
  moving: boolean;
  onClose: () => void;
  onMoveStatus: (item: BacklogItem, targetStatus: BacklogItemStatus) => Promise<void>;
  onUpdated: (item: BacklogItem, notice?: string) => void;
  onDeleted: (id: string) => void;
}

export function BacklogDetailModal({
  item,
  assetName,
  isCto = false,
  moving,
  onClose,
  onMoveStatus,
  onUpdated,
  onDeleted,
}: BacklogDetailModalProps) {
  const [cardBusy, setCardBusy] = useState(false);

  useEffect(() => {
    setCardBusy(false);
  }, [item?.id]);

  if (!item) return null;

  const isLocked = moving || cardBusy;

  return (
    <DialogModal
      open={Boolean(item)}
      onClose={onClose}
      size="xl"
      title={item.title}
      description="Edita estado, prioridad, Comanda Venom o descarta con aprendizaje en Memoria Viva."
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-surface-muted/40 p-2.5">
          <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
            Mover columna (sin lanzar Venom automáticamente)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[...KANBAN_COLUMNS, DISMISSED_KANBAN_COLUMN].map((col) => {
              const active = item.status === col.status;
              return (
                <button
                  key={col.status}
                  type="button"
                  disabled={active || isLocked}
                  onClick={() => void onMoveStatus(item, col.status)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-accent text-accent-fg'
                      : 'border border-border bg-surface text-fg-muted hover:text-fg disabled:opacity-50'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${col.dotClass}`} aria-hidden="true" />
                  {col.label}
                </button>
              );
            })}
          </div>
        </div>

        <BacklogItemCard
          key={item.id}
          item={item}
          assetName={assetName}
          isCto={isCto}
          embedded
          defaultExpanded={item.venom_spec_md.trim().length > 0}
          externalBusy={moving}
          onBusyChange={setCardBusy}
          onUpdated={onUpdated}
          onDeleted={(id) => {
            onDeleted(id);
            onClose();
          }}
        />
      </div>
    </DialogModal>
  );
}
