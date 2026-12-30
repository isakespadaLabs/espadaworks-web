/**
 * @file governance.schemas.ts
 * @module brain
 * @tags @tag:api:schema @tag:flow:backlog @tag:data:brain_backlog
 * @summary Esquemas, extractor y cliente API de gobernanza CTO y dudas IA en el Backlog.
 */

import { z } from 'zod';
import { brainRequest } from './brain.http';
import { backlogItemSchema, type BacklogItem } from './brain.schemas';

export type ExecutionTarget = 'ai_autonomous' | 'hybrid_review' | 'human_manual';
export type TechnicalScope =
  | 'mobile_ui'
  | 'mobile_logic'
  | 'backend_db'
  | 'store_console'
  | 'legal_privacy'
  | 'other';

const decisionProposalSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  impact_level: z.enum(['low', 'medium', 'high']).default('medium'),
  recommended: z.boolean().default(false),
  pros: z.array(z.string()).default([]),
  cons: z.array(z.string()).default([]),
});

export type DecisionProposal = z.infer<typeof decisionProposalSchema>;

export interface ExtractedBacklogGovernance {
  executionTarget: ExecutionTarget;
  technicalScope: TechnicalScope;
  requiresCtoApproval: boolean;
  ctoRiskReason: string | null;
  ctoApprovedAt: string | null;
  ctoApprovedBy: string | null;
  ctoApprovalRequestedAt: string | null;
  ctoApprovalRequestedBy: string | null;
  hasDoubts: boolean;
  humanReason: string | null;
  decisionProposals: DecisionProposal[];
  selectedProposalId: string | null;
}

const VALID_SCOPES = new Set<string>([
  'mobile_ui',
  'mobile_logic',
  'backend_db',
  'store_console',
  'legal_privacy',
  'other',
]);

const HIGH_RISK_KEYWORDS_RE =
  /\b(?:sql|rls|row level security|migraci[oó]n|migration|postgres|supabase\s+auth|oauth|jwt|stripe|revenuecat|suscripci[oó]n|subscription|billing|pago|pagos|payment|checkout|rgpd|gdpr|ccpa|delete\s+account|eliminar\s+cuenta|encryption|cifrado|webhook\s+secret|hmac|permisos?\s+admin|roles?\s+de\s+acceso|app\s+store\s+connect|play\s+console|dns)\b/i;

export function extractBacklogGovernance(item: BacklogItem): ExtractedBacklogGovernance {
  const meta = item.app_metadata ?? {};
  const executionTarget: ExecutionTarget =
    meta.execution_target === 'hybrid_review' || meta.execution_target === 'human_manual'
      ? meta.execution_target
      : 'ai_autonomous';
  const technicalScope: TechnicalScope =
    typeof meta.technical_scope === 'string' && VALID_SCOPES.has(meta.technical_scope)
      ? (meta.technical_scope as TechnicalScope)
      : 'other';

  const parsedProposals = z.array(decisionProposalSchema).safeParse(meta.decision_proposals);
  const decisionProposals = parsedProposals.success ? parsedProposals.data : [];
  const selectedProposalId =
    typeof meta.selected_proposal_id === 'string' && meta.selected_proposal_id.trim()
      ? meta.selected_proposal_id.trim()
      : null;

  const corpus = [item.title, item.summary_md, item.venom_spec_md].filter(Boolean).join('\n');
  const keywordHighRisk = HIGH_RISK_KEYWORDS_RE.test(corpus);

  const inferredHigh =
    executionTarget !== 'ai_autonomous' ||
    item.effort_level === 'high' ||
    item.kind === 'security_hardening' ||
    technicalScope === 'backend_db' ||
    technicalScope === 'store_console' ||
    technicalScope === 'legal_privacy' ||
    keywordHighRisk;

  const requiresCtoApproval =
    meta.cto_risk_override === false
      ? false
      : meta.requires_cto_approval === true || inferredHigh;

  const inferredReason =
    typeof meta.cto_risk_reason === 'string' && meta.cto_risk_reason.trim()
      ? meta.cto_risk_reason
      : keywordHighRisk
        ? 'Detectado impacto en BD/RLS, auth, pagos o privacidad RGPD.'
        : item.effort_level === 'high'
          ? 'Complejidad técnica alta (multi-archivo o refactor crítico).'
          : item.kind === 'security_hardening'
            ? 'Tarea de seguridad / hardening.'
            : null;

  const hasDoubts =
    (meta.has_doubts === true || decisionProposals.length > 0) && !selectedProposalId;

  return {
    executionTarget,
    technicalScope,
    requiresCtoApproval,
    ctoRiskReason: inferredReason,
    ctoApprovedAt: typeof meta.cto_approved_at === 'string' ? meta.cto_approved_at : null,
    ctoApprovedBy: typeof meta.cto_approved_by === 'string' ? meta.cto_approved_by : null,
    ctoApprovalRequestedAt:
      typeof meta.cto_approval_requested_at === 'string' ? meta.cto_approval_requested_at : null,
    ctoApprovalRequestedBy:
      typeof meta.cto_approval_requested_by === 'string' ? meta.cto_approval_requested_by : null,
    hasDoubts,
    humanReason: typeof meta.human_reason === 'string' ? meta.human_reason : null,
    decisionProposals,
    selectedProposalId,
  };
}

export const backlogGovernanceClient = {
  applyBacklogCtoApproval: (
    id: string,
    payload: { action: 'request' | 'approve' | 'revoke'; note?: string },
  ): Promise<BacklogItem> =>
    brainRequest(`/api/v1/backlog/${encodeURIComponent(id)}/cto-approval`, backlogItemSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  selectBacklogProposal: (id: string, proposalId: string): Promise<BacklogItem> =>
    brainRequest(`/api/v1/backlog/${encodeURIComponent(id)}/select-proposal`, backlogItemSchema, {
      method: 'POST',
      body: JSON.stringify({ proposal_id: proposalId }),
    }),
};
