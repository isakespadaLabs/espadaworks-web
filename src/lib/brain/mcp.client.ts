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

export const mcpPresetSchema = z.object({
  id: z.string(),
  label: z.string(),
  name: z.string(),
  server_url: z.string(),
  transport: mcpTransportSchema,
  auth_type: mcpAuthTypeSchema,
  auth_header_name: z.string(),
  write_policy: mcpWritePolicySchema,
  sensitivity: mcpSensitivitySchema,
  description: z.string(),
  token_help_url: z.string().nullish(),
  token_help_label: z.string().nullish(),
});

export const mcpServerExposureSchema = z.object({
  enabled: z.boolean(),
  readOnly: z.boolean(),
  allowPrivate: z.boolean(),
  toolsCount: z.number(),
  resourcesCount: z.number(),
  promptsCount: z.number(),
});

export const mcpListResponseSchema = z.object({
  servers: z.array(mcpServerSchema),
  encryptionConfigured: z.boolean(),
  presets: z.array(mcpPresetSchema).default([]),
  serverExposure: mcpServerExposureSchema.optional(),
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
export type McpPreset = z.infer<typeof mcpPresetSchema>;
export type McpServerExposure = z.infer<typeof mcpServerExposureSchema>;
export type McpTransport = z.infer<typeof mcpTransportSchema>;
export type McpAuthType = z.infer<typeof mcpAuthTypeSchema>;
export type McpWritePolicy = z.infer<typeof mcpWritePolicySchema>;
export type McpSensitivity = z.infer<typeof mcpSensitivitySchema>;

export const FALLBACK_MCP_PRESETS: McpPreset[] = [
  {
    id: 'stripe',
    label: 'Stripe',
    name: 'Stripe',
    server_url: 'https://mcp.stripe.com',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'private_only',
    description: 'Clientes, facturas, suscripciones, enlaces de pago y cobros en Stripe',
    token_help_url: 'https://dashboard.stripe.com/apikeys',
    token_help_label: 'Abrir Stripe API Keys (usa una Restricted Key rk_live_...)',
  },
  {
    id: 'notion',
    label: 'Notion',
    name: 'Notion',
    server_url: 'https://mcp.notion.com/mcp',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'private_only',
    description: 'Páginas, wikis, bases de datos y documentación interna en Notion',
    token_help_url: 'https://www.notion.so/profile/integrations',
    token_help_label: 'Abrir integraciones de Notion para crear/copiar tu token',
  },
  {
    id: 'linear',
    label: 'Linear',
    name: 'Linear',
    server_url: 'https://mcp.linear.app/mcp',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'public_safe',
    description: 'Incidencias, proyectos, ciclos y roadmap técnico en Linear',
    token_help_url: 'https://linear.app/settings/account/security',
    token_help_label: 'Abrir Linear Security para generar una Personal API Key',
  },
  {
    id: 'github',
    label: 'GitHub',
    name: 'GitHub',
    server_url: 'https://api.githubcopilot.com/mcp/',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'public_safe',
    description: 'Repositorios, pull requests, issues y releases oficiales de GitHub',
    token_help_url: 'https://github.com/settings/personal-access-tokens',
    token_help_label: 'Abrir GitHub Personal Access Tokens (fine-grained PAT)',
  },
  {
    id: 'zapier',
    label: 'Zapier MCP',
    name: 'Zapier',
    server_url: 'https://mcp.zapier.com/api/mcp/mcp',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'private_only',
    description: 'Puente oficial a miles de apps SaaS (Google Calendar, Sheets, Drive, HubSpot, Holded, Shopify, Slack...)',
    token_help_url: 'https://mcp.zapier.com/',
    token_help_label: 'Abrir Zapier MCP para elegir tus apps y copiar el token',
  },
  {
    id: 'context7',
    label: 'Context7 Docs',
    name: 'Context7 Docs',
    server_url: 'https://mcp.context7.com/mcp',
    transport: 'streamable_http',
    auth_type: 'none',
    auth_header_name: 'Authorization',
    write_policy: 'read_only',
    sensitivity: 'public_safe',
    description: 'Documentación técnica actualizada de librerías y frameworks (funciona gratis sin token)',
    token_help_url: 'https://context7.com/dashboard',
    token_help_label: 'Opcional: Context7 Dashboard (no requiere API key para empezar)',
  },
  {
    id: 'venom',
    label: 'Venom (Fábrica)',
    name: 'Venom',
    server_url: 'https://venom.espadaworks.com/mcp',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'public_safe',
    description: 'Fábrica autónoma de código Venom (La Churrería): repos Git, Project Doctor, misiones en ramas aisladas y PRs GitHub',
    token_help_url: null,
    token_help_label: 'Usa el token VENOM_MCP_TOKEN configurado en tu contenedor Venom en Coolify',
  },
  {
    id: 'custom',
    label: 'MCP propio',
    name: '',
    server_url: 'https://',
    transport: 'streamable_http',
    auth_type: 'bearer',
    auth_header_name: 'Authorization',
    write_policy: 'confirm_writes',
    sensitivity: 'public_safe',
    description: 'Conecta cualquier servidor MCP remoto propio (Streamable HTTP / JSON-RPC sobre HTTPS)',
    token_help_url: null,
    token_help_label: null,
  },
];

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
  list: (): Promise<{
    servers: McpServer[];
    encryptionConfigured: boolean;
    presets: McpPreset[];
    serverExposure?: McpServerExposure;
  }> => brainRequest('/api/v1/mcp/servers', mcpListResponseSchema),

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
