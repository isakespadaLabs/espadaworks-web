/**
 * @file skills.client.ts
 * @module assistant
 * @tags @tag:api:client @tag:flow:brain-skills @tag:data:brain_skills
 * @summary Cliente HTTP y esquemas Zod para el Motor de Skills Declarativas (brain_skills) y packs JSON portables.
 */
import { z } from 'zod';
import { brainRequest } from './brain.http';

export const brainSkillOriginSchema = z.enum(['official_pack', 'owner_manual', 'brain_proposed']);
export const brainSkillSensitivitySchema = z.enum(['public_safe', 'private_only']);

export const brainSkillSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  trigger_hint: z.string(),
  instructions_md: z.string(),
  allowed_tools: z.array(z.string()).default([]),
  origin: brainSkillOriginSchema,
  pack_key: z.string().nullish(),
  pack_version: z.string().nullish(),
  sensitivity: brainSkillSensitivitySchema,
  requires_approval: z.boolean(),
  is_active: z.boolean(),
  usage_count: z.number(),
  last_used_at: z.string().nullish(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const skillsListResponseSchema = z.object({
  skills: z.array(brainSkillSchema),
});

export const skillsPackExportSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  packKey: z.string().nullish(),
  packVersion: z.string().nullish(),
  exportedCount: z.number(),
  excludedPrivateCount: z.number(),
  skills: z.array(z.record(z.unknown())),
});

export const skillsPackImportResultSchema = z.object({
  imported: z.number(),
  updated: z.number(),
  skipped: z.number(),
  warnings: z.array(z.string()),
});

export type BrainSkill = z.infer<typeof brainSkillSchema>;
export type BrainSkillOrigin = z.infer<typeof brainSkillOriginSchema>;
export type BrainSkillSensitivity = z.infer<typeof brainSkillSensitivitySchema>;
export type SkillsPackExport = z.infer<typeof skillsPackExportSchema>;
export type SkillsPackImportResult = z.infer<typeof skillsPackImportResultSchema>;

export interface CreateSkillPayload {
  slug?: string;
  name: string;
  description: string;
  trigger_hint: string;
  instructions_md: string;
  allowed_tools?: string[];
  sensitivity?: BrainSkillSensitivity;
  requires_approval?: boolean;
  is_active?: boolean;
}

export type UpdateSkillPayload = Partial<Omit<CreateSkillPayload, 'slug'>>;

export const skillsApi = {
  list: async (): Promise<BrainSkill[]> => {
    const res = await brainRequest('/api/v1/skills', skillsListResponseSchema);
    return res.skills;
  },

  create: (payload: CreateSkillPayload): Promise<BrainSkill> =>
    brainRequest('/api/v1/skills', brainSkillSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateSkillPayload): Promise<BrainSkill> =>
    brainRequest(`/api/v1/skills/${encodeURIComponent(id)}`, brainSkillSchema, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string): Promise<{ deleted: true; id: string }> =>
    brainRequest(
      `/api/v1/skills/${encodeURIComponent(id)}`,
      z.object({ deleted: z.literal(true), id: z.string() }),
      { method: 'DELETE' },
    ),

  exportPack: (includePrivate = false): Promise<SkillsPackExport> =>
    brainRequest(
      `/api/v1/skills/export?include_private=${includePrivate ? 'true' : 'false'}`,
      skillsPackExportSchema,
    ),

  importPack: (payload: {
    mode: 'official_pack' | 'local_import';
    overwrite_existing?: boolean;
    pack_key?: string | null;
    pack_version?: string | null;
    skills: unknown[];
  }): Promise<SkillsPackImportResult> =>
    brainRequest('/api/v1/skills/import', skillsPackImportResultSchema, {
      method: 'POST',
      body: JSON.stringify({ schemaVersion: 1, ...payload }),
    }),
};
