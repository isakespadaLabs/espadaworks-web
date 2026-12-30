/**
 * @file changelog.schemas.ts
 * @module brain
 * @tags @tag:api:schema @tag:flow:backlog @tag:data:brain_backlog
 * @summary Esquemas Zod y helpers de extracción para metadatos de Changelog público multi-idioma.
 */

import { z } from 'zod';
import { backlogItemSchema, type BacklogItem } from './brain.schemas';

export const CHANGELOG_LANGS = ['es', 'en', 'de', 'pt', 'ja'] as const;
export type ChangelogLang = (typeof CHANGELOG_LANGS)[number];

export const changelogTranslationEntrySchema = z.object({
  title: z.string(),
  description: z.string().default(''),
});

export const changelogI18nMapSchema = z.object({
  es: changelogTranslationEntrySchema.optional(),
  en: changelogTranslationEntrySchema.optional(),
  de: changelogTranslationEntrySchema.optional(),
  pt: changelogTranslationEntrySchema.optional(),
  ja: changelogTranslationEntrySchema.optional(),
});

export const translateBacklogChangelogResultSchema = z.object({
  item: backlogItemSchema,
  translated: z.boolean(),
  provider: z.string().nullable(),
  model: z.string().nullable(),
});

export type ChangelogTranslationEntry = z.infer<typeof changelogTranslationEntrySchema>;
export type ChangelogI18nMap = z.infer<typeof changelogI18nMapSchema>;
export type TranslateBacklogChangelogResult = z.infer<typeof translateBacklogChangelogResultSchema>;

export interface BacklogChangelogPatch {
  is_public?: boolean;
  target_version?: string | null;
  title?: string | null;
  description?: string | null;
  i18n?: ChangelogI18nMap | null;
}

export interface ExtractedBacklogChangelogMeta {
  isPublic: boolean;
  targetVersion: string;
  title: string;
  description: string;
  i18n: ChangelogI18nMap | null;
  translatedLangs: ChangelogLang[];
}

export function extractBacklogChangelogMeta(item: BacklogItem): ExtractedBacklogChangelogMeta {
  const meta = item.app_metadata ?? {};
  const isPublic = meta.changelog_is_public === true;
  const targetVersion = typeof meta.target_version === 'string' ? meta.target_version : '';
  const title = typeof meta.changelog_title === 'string' ? meta.changelog_title : '';
  const description =
    typeof meta.changelog_description === 'string' ? meta.changelog_description : '';

  const parsedI18n = changelogI18nMapSchema.safeParse(meta.changelog_i18n);
  const i18n = parsedI18n.success ? parsedI18n.data : null;

  const translatedLangs = CHANGELOG_LANGS.filter(
    (lang) => typeof i18n?.[lang]?.title === 'string' && i18n[lang]!.title.trim().length > 0,
  );

  return {
    isPublic,
    targetVersion,
    title,
    description,
    i18n,
    translatedLangs,
  };
}
