/**
 * @file mailbox.client.ts
 * @module radar
 * @tags @tag:api:client @tag:flow:mailbox-digest @tag:data:brain_mailboxes
 * @summary Cliente HTTP y esquemas Zod para gestión autoservicio de buzones IMAP cifrados y resúmenes privados.
 */
import { z } from 'zod';
import { brainRequest } from './brain.http';

export const mailboxPresetKeySchema = z.enum(['gmail', 'outlook', 'icloud', 'zoho', 'custom']);
export type MailboxPresetKey = z.infer<typeof mailboxPresetKeySchema>;

export const mailboxPresetConfigSchema = z.object({
  label: z.string(),
  host: z.string(),
  port: z.number(),
  secure: z.boolean(),
});

export const mailboxPublicViewSchema = z.object({
  id: z.string().uuid(),
  label: z.string(),
  provider_preset: mailboxPresetKeySchema,
  imap_host: z.string(),
  imap_port: z.number(),
  imap_secure: z.boolean(),
  imap_user: z.string(),
  has_password: z.boolean(),
  folder: z.string(),
  max_emails_per_digest: z.number(),
  is_active: z.boolean(),
  include_in_briefing: z.boolean(),
  last_checked_at: z.string().nullish(),
  last_error: z.string().nullish(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const mailboxListResponseSchema = z.object({
  encryptionConfigured: z.boolean(),
  presets: z.record(mailboxPresetConfigSchema),
  mailboxes: z.array(mailboxPublicViewSchema),
});

export const mailboxTestResultSchema = z.object({
  ok: z.literal(true),
  folder: z.string(),
  totalMessages: z.number(),
  unseenCount: z.number(),
  uidValidity: z.string(),
});

export const mailboxDigestItemSchema = z.object({
  ref: z.string(),
  mailboxId: z.string(),
  mailboxLabel: z.string(),
  folder: z.string(),
  uidValidity: z.string(),
  uid: z.number(),
  from: z.string(),
  subject: z.string(),
  dateIso: z.string(),
  snippet: z.string(),
  isSensitiveAuth: z.boolean(),
  category: z.enum(['action_required', 'informative', 'noise']),
  titleEs: z.string().nullish(),
  summaryEs: z.string(),
  suggestedActionEs: z.string().nullish(),
  importanceScore: z.number().nullish(),
  backlogWorthy: z.boolean().nullish(),
  backlogKind: z.enum(['improve_asset', 'security_hardening', 'new_product_idea', 'research']).nullish(),
});

export const mailboxDigestReportSchema = z.object({
  checkedMailboxes: z.number(),
  totalUnread: z.number(),
  actionRequiredCount: z.number(),
  informativeCount: z.number(),
  noiseCount: z.number(),
  usedPrivateLlm: z.boolean(),
  llmModel: z.string().nullish(),
  costUsd: z.number(),
  headlineEs: z.string(),
  items: z.array(mailboxDigestItemSchema),
  errors: z.array(z.object({ mailboxId: z.string(), label: z.string(), error: z.string() })),
  markdownSummary: z.string(),
  telegramSent: z.boolean().optional(),
});

export type MailboxPublicView = z.infer<typeof mailboxPublicViewSchema>;
export type MailboxListResponse = z.infer<typeof mailboxListResponseSchema>;
export type MailboxTestResult = z.infer<typeof mailboxTestResultSchema>;
export type MailboxDigestReport = z.infer<typeof mailboxDigestReportSchema>;

export interface CreateMailboxPayload {
  label: string;
  provider_preset: MailboxPresetKey;
  imap_host: string;
  imap_port: number;
  imap_secure: boolean;
  imap_user: string;
  password: string;
  folder: string;
  max_emails_per_digest: number;
  is_active: boolean;
  include_in_briefing: boolean;
}

export type UpdateMailboxPayload = Partial<CreateMailboxPayload>;

export const mailboxApi = {
  list: (): Promise<MailboxListResponse> =>
    brainRequest('/api/v1/mailboxes', mailboxListResponseSchema),

  create: (payload: CreateMailboxPayload): Promise<MailboxPublicView> =>
    brainRequest('/api/v1/mailboxes', mailboxPublicViewSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateMailboxPayload): Promise<MailboxPublicView> =>
    brainRequest(`/api/v1/mailboxes/${encodeURIComponent(id)}`, mailboxPublicViewSchema, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string): Promise<{ deleted: true; id: string }> =>
    brainRequest(
      `/api/v1/mailboxes/${encodeURIComponent(id)}`,
      z.object({ deleted: z.literal(true), id: z.string() }),
      { method: 'DELETE' },
    ),

  testConnection: (id: string): Promise<MailboxTestResult> =>
    brainRequest(`/api/v1/mailboxes/${encodeURIComponent(id)}/test`, mailboxTestResultSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  runDigest: (payload?: {
    hours_back?: number;
    send_telegram?: boolean;
    mailbox_ids?: string[];
  }): Promise<MailboxDigestReport> =>
    brainRequest('/api/v1/mailboxes/digest', mailboxDigestReportSchema, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),

  sendToBacklog: (payload: {
    title: string;
    mailbox_label: string;
    from: string;
    plain_summary_es: string;
    suggested_action_es?: string | null;
    category: 'action_required' | 'informative' | 'noise';
    kind?: 'improve_asset' | 'security_hardening' | 'new_product_idea' | 'research';
    priority_score?: number;
  }): Promise<{ alreadyExisted: boolean; item: { id: string; title: string; priority_score: number } }> =>
    brainRequest(
      '/api/v1/mailboxes/to-backlog',
      z.object({
        alreadyExisted: z.boolean(),
        item: z.object({ id: z.string(), title: z.string(), priority_score: z.number() }),
      }),
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
};
