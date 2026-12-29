/**
 * @file McpServersTab.tsx
 * @module assistant
 * @tags @tag:ui:component @tag:flow:brain-mcp @tag:data:brain_mcp_servers
 * @summary Pestaña autoservicio de servidores MCP dinámicos en /brain/assistant con sincronización, inspector de herramientas y políticas HITL.
 */
'use client';

import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Edit3,
  Lock,
  Pause,
  Play,
  Plug,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mcpApi, type McpPreset, type McpServer, type McpServerExposure } from '@/lib/brain/mcp.client';
import { McpServerExposureCard } from './McpServerExposureCard';
import { McpServerForm } from './McpServerForm';

interface McpServersTabProps {
  servers: McpServer[];
  presets: McpPreset[];
  serverExposure?: McpServerExposure;
  initialPresetId?: string | null;
  onClearPresetParam?: () => void;
  encryptionConfigured: boolean;
  loadError: string | null;
  onChanged: (message: string) => Promise<void>;
  onError: (message: string) => void;
}

const POLICY_LABELS: Record<McpServer['write_policy'], { label: string; tone: 'info' | 'warning' | 'success' }> = {
  read_only: { label: 'Solo lectura', tone: 'success' },
  confirm_writes: { label: 'HITL escrituras', tone: 'info' },
  confirm_all: { label: 'HITL todo', tone: 'warning' },
};

export function McpServersTab({
  servers,
  presets,
  serverExposure,
  initialPresetId,
  onClearPresetParam,
  encryptionConfigured,
  loadError,
  onChanged,
  onError,
}: McpServersTabProps) {
  const [creating, setCreating] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [editing, setEditing] = useState<McpServer | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialPresetId) return;
    const matched = presets.find((p) => p.id === initialPresetId);
    if (!matched) return;
    setEditing(null);
    setActivePresetId(matched.id);
    setCreating(true);
  }, [initialPresetId, presets]);

  async function handleSync(srv: McpServer) {
    setBusyId(`sync:${srv.id}`);
    try {
      const synced = await mcpApi.sync(srv.id);
      await onChanged(`MCP "${synced.name}" sincronizado: ${synced.tools_count} herramienta(s) detectada(s).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error sincronizando servidor MCP.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(srv: McpServer) {
    setBusyId(`toggle:${srv.id}`);
    try {
      const updated = await mcpApi.update(srv.id, { is_active: !srv.is_active });
      await onChanged(`MCP "${updated.name}" ${updated.is_active ? 'activado' : 'pausado'}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo cambiar el estado del servidor MCP.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(srv: McpServer) {
    if (!window.confirm(`¿Eliminar el servidor MCP "${srv.name}" y su secreto cifrado?`)) return;
    setBusyId(`del:${srv.id}`);
    try {
      await mcpApi.remove(srv.id);
      await onChanged(`Servidor MCP "${srv.name}" eliminado.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo eliminar el servidor MCP.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-fg-muted">
          Conecta herramientas SaaS externas por MCP (Streamable HTTP) sin programar módulos nuevos. El Brain usa{' '}
          <strong>Tool Search</strong> sobre el catálogo cacheado y exige aprobación HITL en escrituras.
        </p>
        <ActionButton
          variant="primary"
          onClick={() => {
            setEditing(null);
            setActivePresetId(null);
            setCreating(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Conectar MCP
        </ActionButton>
      </div>

      <McpServerExposureCard exposure={serverExposure} />

      {!encryptionConfigured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Falta configurar <code>MAILBOX_ENCRYPTION_KEY</code> o <code>MCP_ENCRYPTION_KEY</code> (32 bytes) en
            Coolify para guardar servidores MCP con token cifrado.
          </span>
        </div>
      )}

      {loadError && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          {loadError} (verifica haber ejecutado <code>scratch/update_brain_mcp_servers.sql</code> en Supabase).
        </div>
      )}

      {(creating || editing) && (
        <McpServerForm
          key={editing?.id ?? `__new__:${activePresetId ?? ''}`}
          editing={editing}
          presets={presets}
          initialPresetId={activePresetId}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
            setActivePresetId(null);
            if (initialPresetId) onClearPresetParam?.();
          }}
          onSaved={async (msg) => {
            setCreating(false);
            setEditing(null);
            setActivePresetId(null);
            if (initialPresetId) onClearPresetParam?.();
            await onChanged(msg);
          }}
        />
      )}

      {servers.length === 0 && !creating ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-fg-muted">
          Aún no hay servidores MCP conectados. Pulsa <strong>Conectar MCP</strong> para enlazar Stripe, Notion,
          Linear, Zapier o cualquier servidor MCP remoto.
        </div>
      ) : (
        <div className="space-y-2">
          {servers.map((srv) => {
            const expanded = expandedId === srv.id;
            const policy = POLICY_LABELS[srv.write_policy];
            const isSyncing = busyId === `sync:${srv.id}`;
            return (
              <div key={srv.id} className="space-y-2 rounded-lg border border-border bg-bg p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Plug className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="text-xs font-semibold">{srv.name}</span>
                      <code className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-fg-muted">{srv.slug}</code>
                      <StatusBadge tone={srv.is_active ? 'success' : 'neutral'}>
                        {srv.is_active ? 'Activo' : 'Pausado'}
                      </StatusBadge>
                      <StatusBadge tone={policy.tone}>{policy.label}</StatusBadge>
                      {srv.sensitivity === 'private_only' && (
                        <StatusBadge tone="warning">
                          <Lock className="mr-0.5 inline h-2.5 w-2.5" />
                          Privado
                        </StatusBadge>
                      )}
                      <StatusBadge tone="neutral">{srv.tools_count} tools</StatusBadge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <p className="min-w-0 truncate font-mono text-[11px] text-fg-muted">{srv.server_url}</p>
                      {(srv.slug === 'venom' || srv.slug.startsWith('venom-')) && (
                        <a
                          href={`https://${srv.server_url.replace(/^https?:\/\//i, '').replace(/\/mcp\/?$/, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 whitespace-nowrap text-[11px] text-accent transition hover:underline"
                        >
                          Abrir Cristal 3D
                        </a>
                      )}
                    </div>
                    {srv.description && <p className="text-xs text-fg-muted">{srv.description}</p>}
                    {srv.last_error && (
                      <p className="rounded border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-500">
                        Último error: {srv.last_error}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleSync(srv)}
                      title="Probar conexión y sincronizar catálogo tools/list"
                      className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-1 text-[11px] text-fg-muted transition hover:text-fg disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />
                      {isSyncing ? 'Sincronizando…' : 'Sincronizar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : srv.id)}
                      className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-1 text-[11px] text-fg-muted transition hover:text-fg"
                    >
                      {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      Tools
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreating(false);
                        setEditing(srv);
                      }}
                      className="rounded border border-border bg-surface p-1 text-fg-muted transition hover:text-fg"
                      title="Editar servidor MCP"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleToggleActive(srv)}
                      className="rounded border border-border bg-surface p-1 text-fg-muted transition hover:text-fg disabled:opacity-50"
                      title={srv.is_active ? 'Pausar conector' : 'Activar conector'}
                    >
                      {srv.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void handleDelete(srv)}
                      className="rounded border border-border bg-surface p-1 text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
                      title="Eliminar servidor MCP"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-1.5 border-t border-border pt-2">
                    {srv.cached_tools.length === 0 ? (
                      <p className="text-[11px] text-fg-muted">
                        Sin herramientas cacheadas todavía. Pulsa <strong>Sincronizar</strong> para descubrir el
                        catálogo.
                      </p>
                    ) : (
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {srv.cached_tools.map((tool) => (
                          <div key={tool.name} className="rounded border border-border bg-surface p-2 text-[11px]">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <code className="font-semibold text-fg">{tool.name}</code>
                              <span
                                className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                  tool.is_write
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                <ShieldCheck className="h-2.5 w-2.5" />
                                {tool.is_write ? 'Escritura · HITL' : 'Lectura'}
                              </span>
                            </div>
                            {tool.description && <p className="mt-1 text-fg-muted">{tool.description}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
