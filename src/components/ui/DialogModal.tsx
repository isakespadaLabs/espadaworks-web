/**
 * @file DialogModal.tsx
 * @module ui
 * @tags @tag:ui:modal @tag:flow:core @tag:data:ui
 * @summary Envoltorio canónico de modal web para formularios de creación y edición.
 */
'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

interface DialogModalProps {
  open: boolean;
  title: string;
  description?: string;
  size?: 'md' | 'xl';
  onClose: () => void;
  children: ReactNode;
}

export function DialogModal({
  open,
  title,
  description,
  size = 'md',
  onClose,
  children,
}: DialogModalProps) {
  const mouseDownOnBackdropRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass = size === 'xl' ? 'max-w-3xl' : 'max-w-lg';

  return (
    <div
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        mouseDownOnBackdropRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const shouldClose = mouseDownOnBackdropRef.current && e.target === e.currentTarget;
        mouseDownOnBackdropRef.current = false;
        if (shouldClose) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-2xl ${widthClass}`}
      >
        <div className="mb-4 flex shrink-0 items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-fg">{title}</h2>
            {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="shrink-0 rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
      </div>
    </div>
  );
}
