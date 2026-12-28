/**
 * @file McpServerForm.tsx
 * @module assistant
 * @tags @tag:ui:form @tag:flow:brain-mcp @tag:data:brain_mcp_servers
 * @summary Formulario autoservicio para conectar o editar un servidor MCP remoto con presets, cifrado AES-256-GCM y política HITL.
 */
'use client';

import { ExternalLink, Lock, Plug, Save, Shield, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import {
  FALLBACK_MCP_PRESETS,
  mcpApi,
  type McpAuthType,
  type McpPreset,
  type McpSensitivity,
  type McpServer,
  type McpWritePolicy,
} from '@/lib/brain/mcp.client';

interface McpServerFormProps {
  editing: McpServer | null;
  presets?: McpPreset[];
  initialPresetId?: string | null;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}

function slugifyClient(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

export function McpServerForm({ editing, presets, initialPresetId, onCancel, onSaved }: McpServerFormProps) {
  const catalog = presets && presets.length > 0 ? presets : FALLBACK_MCP_PRESETS;
  const initialPreset = !editing && initialPresetId ? catalog.find((p) => p.id === initialPresetId) ?? null : null;
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(initialPreset?.id ?? null);
  const [name, setName] = useState(editing?.name ?? initialPreset?.name ?? '');
  const [slug, setSlug] = useState(editing?.slug ?? (initialPreset?.name ? slugifyClient(initialPreset.name) : ''));
  const [description, setDescription] = useState(editing?.description ?? initialPreset?.description ?? '');
  const [serverUrl, setServerUrl] = useState(editing?.server_url ?? initialPreset?.server_url ?? '');
  const [authType, setAuthType] = useState<McpAuthType>(editing?.auth_type ?? initialPreset?.auth_type ?? 'bearer');
  const [authHeaderName, setAuthHeaderName] = useState(
    editing?.auth_header_name ?? initialPreset?.auth_header_name ?? 'Authorization',
  );
  const [authSecret, setAuthSecret] = useState('');
  const [writePolicy, setWritePolicy] = useState<McpWritePolicy>(
    editing?.write_policy ?? initialPreset?.write_policy ?? 'confirm_writes',
  );
  const [sensitivity, setSensitivity] = useState<McpSensitivity>(
    editing?.sensitivity ?? initialPreset?.sensitivity ?? 'public_safe',
  );
  const [timeoutSec, setTimeoutSec] = useState(String(Math.round((editing?.timeout_ms ?? 15000) / 1000)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const secretInputRef = useRef<HTMLInputElement>(null);
  const autoFocusedPresetRef = useRef<string | null>(null);

  const activePreset = !editing && selectedPresetId ? catalog.find((p) => p.id === selectedPresetId) ?? null : null;
  const showDeepLinkBanner = Boolean(
    activePreset && initialPreset && activePreset.id === initialPreset.id && activePreset.id !== 'custom',
  );

  useEffect(() => {
    if (
      !editing &&
      initialPresetId &&
      initialPreset &&
      initialPreset.id !== 'custom' &&
      initialPreset.auth_type !== 'none' &&
      autoFocusedPresetRef.current !== initialPresetId
    ) {
      autoFocusedPresetRef.current = initialPresetId;
      secretInputRef.current?.focus();
    }
  }, [editing, initialPresetId, initialPreset]);

  function applyPreset(preset: McpPreset) {
    setSelectedPresetId(preset.id);
    setName(preset.name);
    setSlug(slugifyClient(preset.name));
    setServerUrl(preset.server_url);
    setAuthType(preset.auth_type);
    setAuthHeaderName(preset.auth_header_name);
    setDescription(preset.description);
    setWritePolicy(preset.write_policy);
    setSensitivity(preset.sensitivity);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const timeoutMs = Math.max(2000, Math.min(45000, Math.round((Number(timeoutSec) || 15) * 1000)));
      if (editing) {
        const updated = await mcpApi.update(editing.id, {
          name: name.trim(),
          description: description.trim(),
          server_url: serverUrl.trim(),
          auth_type: authType,
          auth_header_name: authHeaderName.trim() || 'Authorization',
          ...(authSecret.trim() ? { auth_secret: authSecret.trim() } : {}),
          write_policy: writePolicy,
          sensitivity,
          timeout_ms: timeoutMs,
        });
        await onSaved(`Servidor MCP "${updated.name}" actualizado.`);
      } else {
        const res = await mcpApi.create({
          slug: slug.trim() ? slugifyClient(slug) : undefined,
          name: name.trim(),
          description: description.trim(),
          server_url: serverUrl.trim(),
          auth_type: authType,
          auth_header_name: authHeaderName.trim() || 'Authorization',
          ...(authType !== 'none' ? { auth_secret: authSecret.trim() } : {}),
          write_policy: writePolicy,
          sensitivity,
          timeout_ms: timeoutMs,
          auto_sync: true,
        });
        const msg = res.syncError
          ? `Servidor MCP "${res.server.name}" guardado, pero falló la sincronización inicial: ${res.syncError}`
          : `Servidor MCP "${res.server.name}" conectado y sincronizado (${res.server.tools_count} herramienta(s)).`;
        await onSaved(msg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el servidor MCP.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 rounded-lg border border-border bg-bg p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Plug className="h-3.5 w-3.5 text-accent" />
          <p className="text-xs font-semibold">
            {editing ? `Editar MCP: ${editing.name}` : 'Conectar nuevo servidor MCP remoto'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded p-1 text-fg-muted transition hover:bg-surface hover:text-fg"
          aria-label="Cerrar formulario"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {!editing && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-fg-muted">Presets oficiales:</span>
            {catalog.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`rounded-md border px-2 py-0.5 text-[11px] transition ${
                  selectedPresetId === p.id
                    ? 'border-accent bg-accent/15 font-medium text-fg'
                    : 'border-border bg-surface text-fg-muted hover:text-fg'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {showDeepLinkBanner && activePreset && (
            <div className="flex items-center gap-1.5 rounded border border-accent/35 bg-accent/10 px-2.5 py-1.5 text-[11px] text-fg">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span>
                Preset verificado <strong>{activePreset.label}</strong> pre-rellenado.{' '}
                {activePreset.auth_type === 'none'
                  ? 'No requiere token: pulsa "Guardar y sincronizar".'
                  : 'Solo pega tu token cifrado abajo y pulsa "Guardar y sincronizar".'}
              </span>
            </div>
          )}
          {activePreset?.token_help_url ? (
            <a
              href={activePreset.token_help_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              {activePreset.token_help_label || `¿Cómo sacar el token de ${activePreset.label}?`}
            </a>
          ) : activePreset?.token_help_label ? (
            <p className="text-[11px] text-fg-muted">{activePreset.token_help_label}</p>
          ) : null}
        </div>
      )}

      <p className="text-[11px] text-fg-muted">
        Los tokens se cifran con AES-256-GCM en servidor (jamás salen en la API ni entran en los backups 3-2-1) y el
        servidor bloquea cualquier IP privada o redirección interna (anti-SSRF).
      </p>

      {error && (
        <div className="rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-500">{error}</div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-[11px] font-medium text-fg-muted">Nombre *</span>
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editing) setSlug(slugifyClient(e.target.value));
            }}
            placeholder="Ej: Stripe Facturación"
            className="w-full rounded border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-medium text-fg-muted">Slug identificador</span>
          <input
            type="text"
            maxLength={80}
            disabled={Boolean(editing)}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="stripe-facturacion"
            className="w-full rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-xs outline-none focus:border-accent disabled:opacity-60"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium text-fg-muted">URL del endpoint MCP (Streamable HTTP / JSON-RPC) *</span>
        <input
          type="url"
          required
          maxLength={500}
          value={serverUrl}
          onChange={(e) => setServerUrl(e.target.value)}
          placeholder="https://mcp.ejemplo.com/mcp"
          className="w-full rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-xs outline-none focus:border-accent"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium text-fg-muted">Descripción breve</span>
        <input
          type="text"
          maxLength={400}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Para qué sirve este conector (ayuda al Brain en el Tool Search)"
          className="w-full rounded border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
        />
      </label>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <label className="space-y-1">
          <span className="text-[11px] font-medium text-fg-muted">Autenticación</span>
          <select
            value={authType}
            onChange={(e) => {
              const next = e.target.value as McpAuthType;
              setAuthType(next);
              if (next === 'bearer') setAuthHeaderName('Authorization');
              if (next === 'api_key_header' && authHeaderName === 'Authorization') setAuthHeaderName('X-API-Key');
            }}
            className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-accent"
          >
            <option value="bearer">Bearer Token</option>
            <option value="api_key_header">Header API Key</option>
            <option value="custom_headers">Headers JSON</option>
            <option value="none">Sin autenticación</option>
          </select>
        </label>

        {authType === 'bearer' || authType === 'api_key_header' ? (
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-fg-muted">Cabecera HTTP</span>
            <input
              type="text"
              maxLength={80}
              value={authHeaderName}
              onChange={(e) => setAuthHeaderName(e.target.value)}
              placeholder="Authorization"
              className="w-full rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-xs outline-none focus:border-accent"
            />
          </label>
        ) : (
          <div />
        )}

        <label className="space-y-1">
          <span className="text-[11px] font-medium text-fg-muted">Timeout (2-45 s)</span>
          <input
            type="number"
            min={2}
            max={45}
            value={timeoutSec}
            onChange={(e) => setTimeoutSec(e.target.value)}
            className="w-full rounded border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
          />
        </label>
      </div>

      {authType !== 'none' && (() => {
        const crossedCustomHeaders = Boolean(
          editing && (editing.auth_type === 'custom_headers') !== (authType === 'custom_headers'),
        );
        const secretRequired = !editing || !editing.has_secret || crossedCustomHeaders;
        return (
          <label className="block space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fg-muted">
              <Lock className="h-3 w-3" />
              {authType === 'custom_headers' ? 'Cabeceras JSON (cifradas)' : 'Token / API Key (cifrado AES-256-GCM)'}
            </span>
            <input
              ref={secretInputRef}
              type="password"
              required={secretRequired}
              value={authSecret}
              onChange={(e) => setAuthSecret(e.target.value)}
              placeholder={
                !secretRequired
                  ? 'Dejar vacío para mantener el secreto cifrado actual'
                  : authType === 'custom_headers'
                    ? '{"X-API-Key":"...","X-Tenant":"..."}'
                    : 'Pega aquí el nuevo token o clave API'
              }
              className="w-full rounded border border-border bg-surface px-2.5 py-1.5 font-mono text-xs outline-none focus:border-accent"
            />
          </label>
        );
      })()}

      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fg-muted">
            <Shield className="h-3 w-3" />
            Política de ejecución (HITL)
          </span>
          <select
            value={writePolicy}
            onChange={(e) => setWritePolicy(e.target.value as McpWritePolicy)}
            className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-accent"
          >
            <option value="confirm_writes">Lecturas automáticas · Escrituras con aprobación HITL (Recomendado)</option>
            <option value="read_only">Solo lectura (bloquea cualquier escritura)</option>
            <option value="confirm_all">Confirmar TODO con aprobación HITL</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-fg-muted">
            <Lock className="h-3 w-3" />
            Privacidad de respuestas
          </span>
          <select
            value={sensitivity}
            onChange={(e) => setSensitivity(e.target.value as McpSensitivity)}
            className="w-full rounded border border-border bg-surface px-2 py-1.5 text-xs outline-none focus:border-accent"
          >
            <option value="public_safe">Estándar (el Brain puede resumir la salida en chat)</option>
            <option value="private_only">Privado (datos sensibles: entrega fuera de banda, 0 fuga Free Tier)</option>
          </select>
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <ActionButton type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </ActionButton>
        <ActionButton type="submit" loading={saving}>
          <Save className="h-3.5 w-3.5" />
          {editing ? 'Guardar cambios' : 'Guardar y sincronizar'}
        </ActionButton>
      </div>
    </form>
  );
}
