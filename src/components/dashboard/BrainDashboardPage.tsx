/**
 * @file BrainDashboardPage.tsx
 * @module dashboard
 * @tags @tag:ui:screen @tag:flow:engine-health @tag:data:health
 * @summary Panel principal de salud del motor labs-brain, worker, presupuesto Free-First y proveedores.
 */
'use client';

import { Activity, Cpu, Database, Download, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { brainApi } from '@/lib/brain/brain.client';
import type { DeepHealth } from '@/lib/brain/brain.schemas';

export function BrainDashboardPage() {
  const [health, setHealth] = useState<DeepHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await brainApi.getDeepHealth();
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo conectar con labs-brain');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  async function handleDownloadBackup() {
    setBackingUp(true);
    setBackupFeedback(null);
    setError(null);
    try {
      const snapshot = await brainApi.getMemoryBackupSnapshot();
      const dateStr = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      const brandSlug = (health?.brandName || 'espadaworks')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'brain';
      anchor.download = `${brandSlug}-memory-backup-${dateStr}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setBackupFeedback(
        `Backup descargado (${snapshot.counts.assets} activos, ${snapshot.counts.contextBlocks} bloques, ${snapshot.counts.lessons} lecciones, ${snapshot.counts.memoryEdges} enlaces${typeof snapshot.counts.backlogItems === 'number' ? `, ${snapshot.counts.backlogItems} tareas backlog` : ''}).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el backup');
    } finally {
      setBackingUp(false);
    }
  }

  const enabledSet = new Set(health?.enabledModules ?? ['assets', 'jobs']);
  const isClientEdition = health?.edition === 'client';
  const safeVenomUrl = (() => {
    const raw = (health?.venomMonitorUrl ?? '').trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Dashboard del Motor</h1>
            {health?.edition && (
              <StatusBadge tone={isClientEdition ? 'info' : 'neutral'}>
                {isClientEdition
                  ? `Client · ${health.brandName || 'Brain'}`
                  : `Founder · ${health.brandName || 'EspadaWorks'}`}
              </StatusBadge>
            )}
          </div>
          <p className="mt-1 text-sm text-fg-muted">
            {isClientEdition ? (
              <>
                Estado en vivo del cerebro de <strong>{health?.brandName || 'Brain'}</strong>, cola de
                trabajos y control de costes <code className="font-mono">Free-First</code>.
              </>
            ) : (
              <>
                Estado en vivo de <code className="font-mono">labs-brain</code>, cola de trabajos y
                control de costes <code className="font-mono">Free-First</code>.
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {safeVenomUrl && (
            <a
              href={safeVenomUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-accent-fg transition hover:opacity-90"
            >
              <Cpu className="h-4 w-4" />
              Cristal 3D Venom
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <ActionButton
            variant="secondary"
            loading={backingUp}
            onClick={() => void handleDownloadBackup()}
          >
            <Download className="h-4 w-4" />
            Backup Memoria (JSON)
          </ActionButton>
          <ActionButton variant="secondary" loading={loading} onClick={() => void loadHealth()}>
            <RefreshCw className="h-4 w-4" />
            Actualizar
          </ActionButton>
        </div>
      </div>

      {backupFeedback && (
        <SurfaceCard className="border-emerald-500/30 bg-emerald-500/5 py-3">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {backupFeedback}
          </p>
        </SurfaceCard>
      )}

      {error && (
        <SurfaceCard className="border-red-500/30 bg-red-500/5">
          <div className="text-sm font-medium text-red-600 dark:text-red-400">
            Error conectando con labs-brain
          </div>
          <p className="mt-1 text-xs text-fg-muted">{error}</p>
        </SurfaceCard>
      )}

      {health && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SurfaceCard>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg-muted">Estado API</span>
                <Activity className="h-4 w-4 text-fg-muted" />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <StatusBadge tone={health.status === 'ok' ? 'success' : 'warning'}>
                  {health.status.toUpperCase()}
                </StatusBadge>
                <span className="font-mono text-xs text-fg-muted">modo {health.mode}</span>
              </div>
            </SurfaceCard>

            <SurfaceCard>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg-muted">Base de Datos</span>
                <Database className="h-4 w-4 text-fg-muted" />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <StatusBadge tone={health.database.connected ? 'success' : 'danger'}>
                  {health.database.connected ? 'Conectada' : 'Error'}
                </StatusBadge>
                <span className="font-mono text-xs text-fg-muted">
                  {health.database.latencyMs} ms
                </span>
              </div>
            </SurfaceCard>

            <SurfaceCard>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg-muted">Worker 24/7</span>
                <Cpu className="h-4 w-4 text-fg-muted" />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <StatusBadge tone={health.worker.running ? 'success' : 'warning'}>
                  {health.worker.running ? 'Activo' : 'Detenido'}
                </StatusBadge>
                <span className="font-mono text-xs text-fg-muted">
                  {health.worker.processedCount} ok / {health.worker.failedCount} err
                </span>
              </div>
            </SurfaceCard>

            <SurfaceCard>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg-muted">Presupuesto IA mes</span>
                <ShieldCheck className="h-4 w-4 text-fg-muted" />
              </div>
              <div className="mt-3 font-mono text-lg font-semibold">
                {health.llm.monthlySpendUsd.toFixed(4)} / {health.llm.maxMonthlyBudgetUsd} USD
              </div>
              <p className="mt-1 text-xs text-fg-muted">
                {health.llm.maxMonthlyBudgetUsd === 0
                  ? 'Modo Free-Only estricto activo'
                  : 'Fallback barato habilitado con tope'}
              </p>
            </SurfaceCard>
          </div>

          <SurfaceCard>
            <h2 className="text-sm font-semibold">Proveedores IA configurados</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(health.llm.providersConfigured).map(([provider, active]) => (
                <StatusBadge key={provider} tone={active ? 'success' : 'neutral'}>
                  <span className="font-mono">{provider}</span>: {active ? 'ON' : 'OFF'}
                </StatusBadge>
              ))}
            </div>
          </SurfaceCard>
        </>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {enabledSet.has('assets') ? (
          <SurfaceCard>
            <h2 className="text-base font-semibold">Activos y Memoria Viva</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Gestiona tu portfolio editable, bloques Core/Archival con etiqueta de sensibilidad y
              lecciones de auto-corrección.
            </p>
            <Link
              href="/brain/assets"
              className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
            >
              Abrir gestor de activos →
            </Link>
          </SurfaceCard>
        ) : (
          <SurfaceCard>
            <h2 className="text-base font-semibold">Backlog Unificado</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Revisa bugs e ideas reportados por usuarios de tu app junto a tus tareas de negocio y
              prioriza qué entra a Venom.
            </p>
            <Link
              href="/brain/backlog"
              className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
            >
              Abrir Backlog →
            </Link>
          </SurfaceCard>
        )}

        {enabledSet.has('jobs') ? (
          <SurfaceCard>
            <h2 className="text-base font-semibold">Cola de Trabajos y Prueba E2E</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Inspecciona trabajos procesados por el worker y dispara un ping E2E para verificar toda
              la tubería.
            </p>
            <Link
              href="/brain/jobs"
              className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
            >
              Abrir monitor de jobs →
            </Link>
          </SurfaceCard>
        ) : (
          <SurfaceCard>
            <h2 className="text-base font-semibold">Buzones de Correo IMAP</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Gestiona tus cuentas de correo en modo solo-lectura (peek) para el briefing de las
              08:30 y envíos directos al backlog.
            </p>
            <Link
              href="/brain/mailboxes"
              className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
            >
              Gestionar buzones →
            </Link>
          </SurfaceCard>
        )}
      </div>
    </div>
  );
}
