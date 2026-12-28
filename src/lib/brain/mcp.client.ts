/**
 * @file mcp.client.ts
 * @module assistant
 * @tags @tag:api:client @tag:flow:brain-mcp @tag:data:brain_mcp_servers
 * @summary Cliente HTTP y esquemas Zod para el Cliente MCP Dinámico (brain_mcp_servers) con Tool Search y cifrado AES-256-GCM.
 */
import { z } from 'zod';
import { brainRequest } from './brain.http';

export const mcpTransportSchema = z.enum(['streamable_http', 'http_jsonrpc']);
export const mcpAuthTypeSchema = z.enum(['none', 'bearer', 'api_key_header', 'custom_headers']);
export const mcpWritePolicySchema = z.enum(['read_only', 'confirm_writes', 'confirm_all']);
export const mcpSensitivitySchema = z.enum(['public_safe', 'private_only']);

export const cachedMcpToolSchema = z.object({
  name: z.string(),
  description: z.string().default(''),
  inputSchema: z.record(z.unknown()).default({}),
  is_write: z.boolean(),
  read_only_hint: z.boolean().optional(),
  destructive_hint: z.boolean().optional(),
});

export const mcpServerSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  server_url: z.string(),
  transport: mcpTransportSchema,
  auth_type: mcpAuthTypeSchema,
  auth_header_name: z.string(),
  has_secret: z.boolean(),
  is_active: z.boolean(),
  sensitivity: mcpSensitivitySchema,
  write_policy: mcpWritePolicySchema,
  cached_tools: z.array(cachedMcpToolSchema).default([]),
  tools_count: z.number(),
  timeout_ms: z.number(),
  last_synced_at: z.string().nullish(),
  last_error: z.string().nullish(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const mcpListResponseSchema = z.object({
  servers: z.array(mcpServerSchema),
  encryptionConfigured: z.boolean(),
});

export const mcpCreateResponseSchema = z.object({
  server: mcpServerSchema,
  syncError: z.string().nullish(),
});

export const mcpSingleResponseSchema = z.object({
  server: mcpServerSchema,
});

export type CachedMcpTool = z.infer<typeof cachedMcpToolSchema>;
export type McpServer = z.infer<typeof mcpServerSchema>;
export type McpTransport = z.infer<typeof mcpTransportSchema>;
export type McpAuthType = z.infer<typeof mcpAuthTypeSchema>;
export type McpWritePolicy = z.infer<typeof mcpWritePolicySchema>;
export type McpSensitivity = z.infer<typeof mcpSensitivitySchema>;

export interface CreateMcpServerPayload {
  slug?: string;
  name: string;
  description?: string;
  server_url: string;
  transport?: McpTransport;
  auth_type?: McpAuthType;
  auth_header_name?: string;
  auth_secret?: string;
  is_active?: boolean;
  sensitivity?: McpSensitivity;
  write_policy?: McpWritePolicy;
  timeout_ms?: number;
  auto_sync?: boolean;
}

export type UpdateMcpServerPayload = Partial<Omit<CreateMcpServerPayload, 'slug' | 'auto_sync'>>;

export const mcpApi = {
  list: (): Promise<{ servers: McpServer[]; encryptionConfigured: boolean }> =>
    brainRequest('/api/v1/mcp/servers', mcpListResponseSchema),

  create: (payload: CreateMcpServerPayload): Promise<{ server: McpServer; syncError?: string | null }> =>
    brainRequest('/api/v1/mcp/servers', mcpCreateResponseSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: async (id: string, payload: UpdateMcpServerPayload): Promise<McpServer> => {
    const res = await brainRequest(`/api/v1/mcp/servers/${encodeURIComponent(id)}`, mcpSingleResponseSchema, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.server;
  },

  remove: (id: string): Promise<{ deleted: true; id: string }> =>
    brainRequest(
      `/api/v1/mcp/servers/${encodeURIComponent(id)}`,
      z.object({ deleted: z.literal(true), id: z.string() }),
      { method: 'DELETE' },
    ),

  sync: async (id: string): Promise<McpServer> => {
    const res = await brainRequest(`/api/v1/mcp/servers/${encodeURIComponent(id)}/sync`, mcpSingleResponseSchema, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return res.server;
  },
};
