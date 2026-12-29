/**
 * @file McpServerExposureCard.tsx
 * @module assistant
 * @tags @tag:ui:card @tag:flow:brain-mcp-server @tag:data:assistant
 * @summary Tarjeta plegable con estado y configuración lista para copiar del Servidor MCP propio (/mcp) para Antigravity, Venom, Claude y Cursor.
 */
'use client';

import { Check, ChevronDown, ChevronUp, Copy, Radio, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getBrainBaseUrl } from '@/lib/brain/brain.http';
import type { McpServerExposure } from '@/lib/brain/mcp.client';

interface McpServerExposureCardProps {
  exposure?: McpServerExposure;
}

export function McpServerExposureCard({ exposure }: McpServerExposureCardProps) {
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const endpointUrl = `${getBrainBaseUrl()}/mcp`;
  const enabled = exposure?.enabled ?? false;

  const ideJsonSnippet = JSON.stringify(
    {
      mcpServers: {
        'espadaworks-brain': {
          url: endpointUrl,
          headers: {
            Authorization: 'Bearer <TU_MCP_SERVER_TOKEN>',
          },
        },
      },
    },
    null,
    2,
  );

  const claudeCliSnippet = `claude mcp add --transport http espadaworks-brain ${endpointUrl} --header "Authorization: Bearer <TU_MCP_SERVER_TOKEN>"`;
  const tokenGenCmd = `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`;

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard bloqueado por contexto inseguro
    }
  }

  return (
    <div className="rounded-lg border border-border bg-bg p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-accent" />
          <span className="text-xs font-semibold">Servidor MCP propio (conectar a Antigravity / Venom / Claude / Cursor)</span>
          <StatusBadge tone={enabled ? 'success' : 'neutral'}>
            {enabled ? 'Activo (/mcp)' : 'Pendiente token'}
          </StatusBadge>
          {enabled && exposure?.readOnly && <StatusBadge tone="info">Solo lectura</StatusBadge>}
          {enabled && (
            <StatusBadge tone="neutral">
              {exposure?.toolsCount ?? 15} tools · {exposure?.resourcesCount ?? 5} recursos
            </StatusBadge>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-fg-muted">
          {open ? 'Ocultar' : 'Ver config'}
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open && (
        <div className="mt-3 space-y-2.5 border-t border-border pt-2.5 text-xs">
          <p className="text-[11px] text-fg-muted">
            Expone tu <strong>Memoria Viva</strong> (Context Pack, Activos, Working Memory, Memoria Episódica, Backlog,
            Lecciones, Skills y Radar) por MCP Streamable HTTP estándar. Nunca expone correos IMAP ni tokens externos.
          </p>

          {!enabled && (
            <div className="space-y-1.5 rounded border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
              <div className="flex items-center justify-between gap-2">
                <span>
                  Añade <code>MCP_SERVER_TOKEN</code> (mín. 24 caracteres) en Coolify para activar <code>POST /mcp</code>.
                </span>
                <button
                  type="button"
                  onClick={() => void copyText('gen', tokenGenCmd)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-500/40 px-2 py-0.5 text-[10px] hover:bg-amber-500/15"
                >
                  {copiedKey === 'gen' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'gen' ? 'Copiado' : 'Copiar generador'}
                </button>
              </div>
              <pre className="overflow-x-auto rounded bg-surface/80 p-1.5 font-mono text-[10px] text-fg">
                {tokenGenCmd}
              </pre>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-surface px-2.5 py-1.5">
            <span className="font-mono text-[11px] text-fg">{endpointUrl}</span>
            <button
              type="button"
              onClick={() => void copyText('url', endpointUrl)}
              className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2 py-0.5 text-[11px] text-fg-muted hover:text-fg"
            >
              {copiedKey === 'url' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'url' ? 'Copiado' : 'Copiar URL'}
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-fg-muted">
                Antigravity (<code>~/.gemini/config/mcp_config.json</code>) / Cursor (<code>.cursor/mcp.json</code>)
              </span>
              <button
                type="button"
                onClick={() => void copyText('json', ideJsonSnippet)}
                className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-[10px] text-fg-muted hover:text-fg"
              >
                {copiedKey === 'json' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'json' ? 'Copiado' : 'Copiar JSON'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded border border-border bg-surface p-2 font-mono text-[10px] text-fg">
              {ideJsonSnippet}
            </pre>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-fg-muted">Claude Code CLI</span>
              <button
                type="button"
                onClick={() => void copyText('cli', claudeCliSnippet)}
                className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5 text-[10px] text-fg-muted hover:text-fg"
              >
                {copiedKey === 'cli' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'cli' ? 'Copiado' : 'Copiar comando'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded border border-border bg-surface p-2 font-mono text-[10px] text-fg">
              {claudeCliSnippet}
            </pre>
          </div>

          <p className="flex items-center gap-1 text-[10px] text-fg-muted">
            <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />
            Privacidad: {exposure?.allowPrivate ? 'incluye bloques private_only' : 'solo public_safe (defecto seguro)'} ·
            Escrituras: {exposure?.readOnly ? 'bloqueadas (solo lectura)' : 'activas con filtro anti-secretos'}.
          </p>
        </div>
      )}
    </div>
  );
}
