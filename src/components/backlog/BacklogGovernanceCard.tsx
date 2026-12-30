/**
 * @file BacklogGovernanceCard.tsx
 * @module backlog
 * @tags @tag:ui:card @tag:flow:backlog @tag:data:brain_backlog
 * @summary Panel de gobernanza CTO (alto impacto), ámbito técnico y resolución de dudas IA (`decision_proposals`).
 */
'use client';

import { AlertTriangle, CheckCircle2, HelpCircle, Lock, ShieldCheck, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { brainApi } from '@/lib/brain/brain.client';
import type { BacklogItem } from '@/lib/brain/brain.schemas';
import { extractBacklogGovernance, type ExecutionTarget, type TechnicalScope } from '@/lib/brain/governance.schemas';

interface BacklogGovernanceCardProps {
  item: BacklogItem;
  isCto: boolean;
  externalBusy?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onUpdated: (item: BacklogItem, notice?: string) => void;
}

const TARGET_LABEL: Record<ExecutionTarget, string> = {
  ai_autonomous: '🤖 IA Autónoma',
  hybrid_review: '🤝 Revisión Híbrida',
  human_manual: '👤 Manual (fuera de código)',
};

const SCOPE_LABEL: Record<TechnicalScope, string> = {
  mobile_ui: 'UI App',
  mobile_logic: 'Lógica App',
  backend_db: 'Backend / SQL',
  store_console: 'Tiendas / Consolas',
  legal_privacy: 'Legal / RGPD',
  other: 'General',
};

export function BacklogGovernanceCard({
  item,
  isCto,
  externalBusy = false,
  onBusyChange,
  onUpdated,
}: BacklogGovernanceCardProps) {
  const gov = extractBacklogGovernance(item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  useEffect(() => () => onBusyChange?.(false), [onBusyChange]);

  const shouldShow =
    gov.requiresCtoApproval ||
    gov.hasDoubts ||
    gov.ctoApprovedAt !== null ||
    gov.executionTarget !== 'ai_autonomous' ||
    gov.technicalScope !== 'other' ||
    gov.decisionProposals.length > 0;

  if (!shouldShow) return null;

  const isLocked = busy || externalBusy;

  async function runCtoAction(action: 'request' | 'approve' | 'revoke') {
    if (isLocked) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await brainApi.applyBacklogCtoApproval(item.id, { action });
      const msg =
        action === 'approve'
          ? 'Visto bueno CTO firmado. La tarea queda desbloqueada para Venom.'
          : action === 'revoke'
            ? 'Visto bueno CTO revocado.'
            : 'Solicitud de visto bueno técnico enviada a EspadaWorks (CTO).';
      onUpdated(updated, msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error actualizando aprobación CTO');
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectProposal(proposalId: string) {
    if (isLocked) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await brainApi.selectBacklogProposal(item.id, proposalId);
      onUpdated(updated, 'Propuesta seleccionada y dudas IA resueltas.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error seleccionando propuesta');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-muted/35 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge tone={gov.executionTarget === 'ai_autonomous' ? 'info' : 'warning'}>
            {TARGET_LABEL[gov.executionTarget]}
          </StatusBadge>
          {gov.technicalScope !== 'other' && (
            <StatusBadge tone="neutral">{SCOPE_LABEL[gov.technicalScope]}</StatusBadge>
          )}
          {gov.requiresCtoApproval && !gov.ctoApprovedAt && (
            <StatusBadge tone="danger">🔒 Alto impacto · Requiere CTO</StatusBadge>
          )}
          {gov.ctoApprovedAt && <StatusBadge tone="success">✅ Aprobada por CTO</StatusBadge>}
          {gov.hasDoubts && <StatusBadge tone="warning">❓ Duda IA pendiente</StatusBadge>}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {gov.hasDoubts && (
        <div className="space-y-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5">
          <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <span className="font-semibold">Decisión pendiente antes de lanzar Venom:</span>
              <p className="mt-0.5">{gov.humanReason ?? 'Elige una propuesta para aclarar el enfoque.'}</p>
            </div>
          </div>

          {gov.decisionProposals.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {gov.decisionProposals.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-lg border border-border bg-surface p-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-fg">{p.title}</span>
                      {p.recommended && <StatusBadge tone="success">Recomendada</StatusBadge>}
                    </div>
                    <p className="mt-1 text-fg-muted">{p.description}</p>
                    {p.pros.length > 0 && (
                      <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                        + {p.pros.join(' · ')}
                      </p>
                    )}
                    {p.cons.length > 0 && (
                      <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                        − {p.cons.join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="mt-2">
                    <ActionButton
                      variant="secondary"
                      loading={busy}
                      disabled={isLocked}
                      className="w-full"
                      onClick={() => void handleSelectProposal(p.id)}
                    >
                      Elegir esta opción
                    </ActionButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {gov.requiresCtoApproval && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-2.5 text-xs ${
            gov.ctoApprovedAt
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {gov.ctoApprovedAt ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div>
              {gov.ctoApprovedAt ? (
                <>
                  <span className="font-semibold">Visto bueno técnico firmado</span>
                  <span className="block text-[11px] opacity-80">
                    Por {gov.ctoApprovedBy ?? 'CTO'} el{' '}
                    {new Date(gov.ctoApprovedAt).toLocaleDateString('es-ES')}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-semibold">
                    Candado de alto impacto activo (Venom bloqueado hasta firma CTO)
                  </span>
                  {gov.ctoRiskReason && (
                    <span className="block text-[11px] opacity-85">{gov.ctoRiskReason}</span>
                  )}
                  {gov.ctoApprovalRequestedAt && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium">
                      <AlertTriangle className="h-3 w-3" />
                      Revisión solicitada por {gov.ctoApprovalRequestedBy ?? 'cliente'} el{' '}
                      {new Date(gov.ctoApprovalRequestedAt).toLocaleDateString('es-ES')}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!gov.ctoApprovedAt && isCto && (
              <ActionButton
                variant="primary"
                loading={busy}
                disabled={isLocked}
                onClick={() => void runCtoAction('approve')}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Aprobar como CTO
              </ActionButton>
            )}
            {!gov.ctoApprovedAt && !isCto && (
              <ActionButton
                variant="secondary"
                loading={busy}
                disabled={isLocked || Boolean(gov.ctoApprovalRequestedAt)}
                onClick={() => void runCtoAction('request')}
              >
                <Lock className="h-3.5 w-3.5" />
                {gov.ctoApprovalRequestedAt ? 'Revisión solicitada' : 'Solicitar visto bueno técnico'}
              </ActionButton>
            )}
            {gov.ctoApprovedAt && isCto && (
              <ActionButton
                variant="ghost"
                loading={busy}
                disabled={isLocked}
                onClick={() => void runCtoAction('revoke')}
              >
                <Undo2 className="h-3.5 w-3.5" />
                Revocar
              </ActionButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
