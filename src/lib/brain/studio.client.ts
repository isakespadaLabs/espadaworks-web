/**
 * @file studio.client.ts
 * @module studio
 * @tags @tag:api:client @tag:flow:studio @tag:data:studio
 * @summary Cliente HTTP y esquemas Zod para el módulo Studio (/api/v1/studio/*).
 */
import { z } from 'zod';
import { brainRequest } from './brain.http';

export const contentPlatformSchema = z.enum(['tiktok', 'instagram', 'youtube', 'youtube_shorts', 'multi']);
export const contentEditProfileSchema = z.enum(['short', 'raw', 'promo']);
export const contentPieceFormatSchema = z.enum(['short', 'raw', 'story', 'promo']);
export const contentWeekDaySchema = z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
export const contentPieceStatusSchema = z.enum([
  'planned',
  'recording',
  'ready_to_edit',
  'editing',
  'in_review',
  'approved',
  'published',
  'archived',
]);

export const hookOptionSchema = z.object({
  angle: z.string(),
  text: z.string(),
  opening_visual: z.string().default(''),
});

export const bodyRailSchema = z.object({
  order: z.number(),
  time_hint: z.string().default(''),
  visual_hint: z.string().default(''),
  idea_to_communicate: z.string(),
});

export const shotItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  kind: z.enum(['talking_head', 'broll', 'screen_peek', 'voiceover']).default('broll'),
  duration_hint: z.string().default(''),
  say_hint: z.string().default(''),
  already_recorded: z.boolean().default(false),
  uploaded_file_id: z.string().nullish(),
  uploaded_file_name: z.string().nullish(),
  uploaded_file_size: z.number().nullish(),
  uploaded_file_url: z.string().nullish(),
});

export type StudioShotItem = z.infer<typeof shotItemSchema>;

export const detectedDriveFileSchema = z.object({
  id: z.string(),
  name: z.string(),
  mime_type: z.string(),
  size_bytes: z.number(),
  modified_at: z.string().nullish(),
  web_view_url: z.string().nullish(),
});

export const renderVersionSchema = z.object({
  id: z.string().uuid(),
  piece_id: z.string().uuid(),
  version_num: z.number(),
  status: z.enum(['queued', 'rendering', 'ready', 'failed']),
  dispatch_mode: z.enum(['mcp', 'queue']),
  drive_output_file_id: z.string().nullish(),
  drive_output_path: z.string().nullish(),
  drive_output_url: z.string().nullish(),
  revision_feedback: z.string().default(''),
  render_seconds: z.number().nullish(),
  error_message: z.string().nullish(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const studioProjectSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  goal_md: z.string(),
  niche_brief: z.string(),
  competitor_handles: z.array(z.string()).default([]),
  anti_copy_rules_md: z.string(),
  use_living_memory: z.boolean(),
  drive_root_folder_id: z.string().nullish(),
  drive_root_folder_url: z.string().nullish(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const studioChannelSchema = z.object({
  id: z.string().uuid(),
  project_id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  handle: z.string(),
  platform: contentPlatformSchema,
  role_goal_md: z.string(),
  weekly_cadence: z
    .object({
      shorts_per_week: z.number().optional(),
      long_videos_per_week: z.number().optional(),
      stories_daily: z.boolean().optional(),
      preferred_days: z.array(contentWeekDaySchema).optional(),
    })
    .default({}),
  voice_rules_md: z.string(),
  default_edit_profile: contentEditProfileSchema,
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const studioPieceSchema = z.object({
  id: z.string().uuid(),
  project_id: z.string().uuid(),
  channel_id: z.string().uuid(),
  week_key: z.string(),
  scheduled_day: contentWeekDaySchema,
  title: z.string(),
  format: contentPieceFormatSchema,
  status: contentPieceStatusSchema,
  hooks_json: z.array(hookOptionSchema).default([]),
  selected_hook_idx: z.number().default(0),
  rails_json: z.array(bodyRailSchema).default([]),
  shots_checklist_json: z.array(shotItemSchema).default([]),
  closing_idea: z.string().default(''),
  copy_draft: z.string().default(''),
  collab_channel_handle: z.string().nullish(),
  drive_folder_id: z.string().nullish(),
  drive_folder_url: z.string().nullish(),
  drive_raw_folder_id: z.string().nullish(),
  drive_output_folder_id: z.string().nullish(),
  detected_raw_files_json: z.array(detectedDriveFileSchema).default([]),
  drive_checked_at: z.string().nullish(),
  current_version: z.number().default(0),
  story_reminded_at: z.string().nullish(),
  versions: z.array(renderVersionSchema).default([]),
  created_at: z.string(),
  updated_at: z.string(),
});

export const studioWorkspaceSchema = z.object({
  currentWeekKey: z.string(),
  currentWeekDay: z.string(),
  driveConfigured: z.boolean(),
  workerConfigured: z.boolean(),
  mcpServerSlug: z.string(),
  projects: z.array(studioProjectSchema),
  channels: z.array(studioChannelSchema),
  snapshots: z.array(z.record(z.unknown())).default([]),
});

export type StudioProject = z.infer<typeof studioProjectSchema>;
export type StudioChannel = z.infer<typeof studioChannelSchema>;
export type StudioPiece = z.infer<typeof studioPieceSchema>;
export type StudioRenderVersion = z.infer<typeof renderVersionSchema>;
export type StudioWorkspaceData = z.infer<typeof studioWorkspaceSchema>;
export type ContentWeekDay = z.infer<typeof contentWeekDaySchema>;
export type ContentPieceFormat = z.infer<typeof contentPieceFormatSchema>;
export type ContentPieceStatus = z.infer<typeof contentPieceStatusSchema>;
export type ContentPlatform = z.infer<typeof contentPlatformSchema>;
export type ContentEditProfile = z.infer<typeof contentEditProfileSchema>;

const pieceWithoutVersionsSchema = studioPieceSchema.omit({ versions: true });

export function shiftIsoWeek(weekKey: string, delta: number): string {
  const match = weekKey.match(/^(\d{4})-W(\d{2})$/);
  if (!match) return weekKey;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7;
  const monday = new Date(jan4.getTime() + ((week - 1) * 7 - (dayOfWeek - 1) + delta * 7) * 86_400_000);
  const target = new Date(monday.getTime() + 3 * 86_400_000);
  const yStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const nextWeek = Math.ceil(((target.getTime() - yStart.getTime()) / 86_400_000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(nextWeek).padStart(2, '0')}`;
}

export interface DriveDirectUploadResult {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink: string | null;
}

/** Sube el archivo directamente desde el navegador a Google Drive (0 bytes pasan por Cloudflare/Brain). */
export function uploadFileToDriveResumable(
  uploadUrl: string,
  file: File,
  mimeType: string,
  onProgress?: (pct: number) => void,
): Promise<DriveDirectUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', mimeType);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onerror = () => reject(new Error('Error de red/CORS subiendo directamente a Google Drive.'));
    xhr.onabort = () => reject(new Error('Subida cancelada.'));
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Google Drive rechazó la subida (HTTP ${xhr.status}).`));
        return;
      }
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          id?: string;
          name?: string;
          mimeType?: string;
          size?: string | number;
          webViewLink?: string;
        };
        if (!parsed.id) {
          reject(new Error('Google Drive no devolvió ID del archivo subido.'));
          return;
        }
        onProgress?.(100);
        resolve({
          id: parsed.id,
          name: parsed.name || file.name,
          mimeType: parsed.mimeType || mimeType,
          size: Number(parsed.size) || file.size,
          webViewLink: parsed.webViewLink ?? null,
        });
      } catch {
        reject(new Error('Respuesta inesperada de Google Drive al finalizar la subida.'));
      }
    };
    xhr.send(file);
  });
}

export const studioApi = {
  getWorkspace: () => brainRequest('/api/v1/studio/workspace', studioWorkspaceSchema),

  createProject: (payload: {
    name: string;
    goal_md?: string;
    niche_brief?: string;
    competitor_handles?: string[];
    anti_copy_rules_md?: string;
    use_living_memory?: boolean;
    drive_root_folder_url?: string | null;
  }) =>
    brainRequest('/api/v1/studio/projects', studioProjectSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteProject: (id: string) =>
    brainRequest(`/api/v1/studio/projects/${id}`, z.object({ deleted: z.literal(true), id: z.string() }), {
      method: 'DELETE',
    }),

  createChannel: (payload: {
    project_id: string;
    name: string;
    handle?: string;
    platform: ContentPlatform;
    role_goal_md?: string;
    weekly_cadence?: {
      shorts_per_week?: number;
      long_videos_per_week?: number;
      stories_daily?: boolean;
      preferred_days?: ContentWeekDay[];
    };
    voice_rules_md?: string;
    default_edit_profile: ContentEditProfile;
  }) =>
    brainRequest('/api/v1/studio/channels', studioChannelSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteChannel: (id: string) =>
    brainRequest(`/api/v1/studio/channels/${id}`, z.object({ deleted: z.literal(true), id: z.string() }), {
      method: 'DELETE',
    }),

  listPieces: (params: { project_id?: string; channel_id?: string; week_key?: string }) => {
    const qs = new URLSearchParams();
    if (params.project_id) qs.set('project_id', params.project_id);
    if (params.channel_id) qs.set('channel_id', params.channel_id);
    if (params.week_key) qs.set('week_key', params.week_key);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return brainRequest(`/api/v1/studio/pieces${suffix}`, z.object({ pieces: z.array(studioPieceSchema) }));
  },

  createPiece: (payload: {
    project_id: string;
    channel_id: string;
    week_key: string;
    scheduled_day: ContentWeekDay;
    title: string;
    format: ContentPieceFormat;
    closing_idea?: string;
    drive_folder_url?: string | null;
  }) =>
    brainRequest('/api/v1/studio/pieces', studioPieceSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePiece: (id: string, patch: Record<string, unknown>) =>
    brainRequest(`/api/v1/studio/pieces/${id}`, pieceWithoutVersionsSchema, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deletePiece: (id: string) =>
    brainRequest(`/api/v1/studio/pieces/${id}`, z.object({ deleted: z.literal(true), id: z.string() }), {
      method: 'DELETE',
    }),

  generateWeek: (
    projectId: string,
    payload: { week_key?: string; focus_note?: string; replace_planned?: boolean; quality_tier?: 'C' | 'B' | 'A' },
  ) =>
    brainRequest(
      `/api/v1/studio/projects/${projectId}/generate-week`,
      z.object({
        weekKey: z.string(),
        weekSummary: z.string(),
        pieces: z.array(studioPieceSchema),
        model: z.string(),
        costUsd: z.number(),
      }),
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  checkDrive: (pieceId: string) =>
    brainRequest(
      `/api/v1/studio/pieces/${pieceId}/check-drive`,
      z.object({
        piece: pieceWithoutVersionsSchema,
        files: z.array(detectedDriveFileSchema),
        folderCreated: z.boolean(),
      }),
      { method: 'POST', body: JSON.stringify({}) },
    ),

  createShotUploadSession: (
    pieceId: string,
    shotId: string,
    payload: { file_name: string; mime_type: string; size_bytes: number; origin?: string },
  ) =>
    brainRequest(
      `/api/v1/studio/pieces/${pieceId}/shots/${encodeURIComponent(shotId)}/upload-session`,
      z.object({
        uploadUrl: z.string().url(),
        targetFileName: z.string(),
        mimeType: z.string(),
        rawFolderId: z.string(),
        rawFolderUrl: z.string(),
      }),
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  attachShotFile: (
    pieceId: string,
    shotId: string,
    payload: { file_id: string; file_name: string; mime_type: string; size_bytes: number; web_view_url?: string | null },
  ) =>
    brainRequest(
      `/api/v1/studio/pieces/${pieceId}/shots/${encodeURIComponent(shotId)}/attach-file`,
      z.object({ piece: pieceWithoutVersionsSchema }),
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  dispatchPiece: (pieceId: string, payload?: { notes?: string; force_queue?: boolean }) =>
    brainRequest(
      `/api/v1/studio/pieces/${pieceId}/dispatch`,
      z.object({
        piece: pieceWithoutVersionsSchema,
        version: renderVersionSchema,
        dispatchedViaMcp: z.boolean(),
        note: z.string(),
      }),
      { method: 'POST', body: JSON.stringify(payload ?? {}) },
    ),

  revisePiece: (pieceId: string, payload: { revision_feedback: string; force_queue?: boolean }) =>
    brainRequest(
      `/api/v1/studio/pieces/${pieceId}/revise`,
      z.object({
        piece: pieceWithoutVersionsSchema,
        version: renderVersionSchema,
        dispatchedViaMcp: z.boolean(),
        note: z.string(),
      }),
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  remindTodayStories: () =>
    brainRequest('/api/v1/studio/stories/remind-today', z.object({ sent: z.number() }), {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
