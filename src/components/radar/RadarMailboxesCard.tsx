/**
 * @file RadarMailboxesCard.tsx
 * @module radar
 * @tags @tag:ui:panel @tag:flow:mailbox-digest @tag:data:brain_mailboxes
 * @summary Gestión autoservicio multi-buzón IMAP en /brain/radar con pruebas de conexión y resumen privado bajo demanda.
 */
'use client';

import {
  BookmarkPlus,
  Check,
  Edit3,
  Mail,
  Pause,
  Play,
  Plug,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  mailboxApi,
  type MailboxDigestReport,
  type MailboxPublicView,
} from '@/lib/brain/mailbox.client';
import { RadarMailboxForm } from './RadarMailboxForm';

function importanceBadgeTone(score: number): 'danger' | 'warning' | 'info' | 'neutral' {
  return score >= 85 ? 'danger' : score >= 65 ? 'warning' : score >= 35 ? 'info' : 'neutral';
}

interface RadarMailboxesCardProps {
  onCountChange?: (count: number) => void;
}

export function RadarMailboxesCard({ onCountChange }: RadarMailboxesCardProps) {
  const [mailboxes, setMailboxes] = useState<MailboxPublicView[]>([]);
  const [encryptionConfigured, setEncryptionConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MailboxPublicView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningDigest, setRunningDigest] = useState(false);
  const [digest, setDigest] = useState<MailboxDigestReport | null>(null);
  const [backlogBusyKey, setBacklogBusyKey] = useState<string | null>(null);
  const [backlogSentKeys, setBacklogSentKeys] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMailboxes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await mailboxApi.list();
      setMailboxes(res.mailboxes);
      setEncryptionConfigured(res.encryptionConfigured);
      onCountChange?.(res.mailboxes.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los buzones IMAP');
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    void loadMailboxes();
  }, [loadMailboxes]);

  async function handleTest(box: MailboxPublicView) {
    setBusyId(box.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await mailboxApi.testConnection(box.id);
      setFeedback(
        `✅ Conexión OK con "${box.label}" (${res.folder}): ${res.unseenCount} sin leer de ${res.totalMessages} mensajes.`,
      );
      await loadMailboxes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error probando la conexión IMAP');
      await loadMailboxes();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(box: MailboxPublicView) {
    setBusyId(box.id);
    setError(null);
    try {
      await mailboxApi.update(box.id, { is_active: !box.is_active });
      await loadMailboxes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el buzón');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleBriefing(box: MailboxPublicView) {
    setBusyId(box.id);
    setError(null);
    try {
      await mailboxApi.update(box.id, { include_in_briefing: !box.include_in_briefing });
      await loadMailboxes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el briefing');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(box: MailboxPublicView) {
    setBusyId(box.id);
    setError(null);
    setFeedback(null);
    try {
      await mailboxApi.remove(box.id);
      setFeedback(`Buzón "${box.label}" eliminado.`);
      await loadMailboxes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el buzón');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRunDigest(sendTelegram: boolean) {
    setRunningDigest(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await mailboxApi.runDigest({ hours_back: 24, send_telegram: sendTelegram });
      setDigest(res);
      setBacklogSentKeys({});
      setFeedback(
        res.telegramSent
          ? `Resumen generado (${res.totalUnread} sin leer) y enviado a Telegram con botones para marcar como leído.`
          : `Resumen privado generado (${res.totalUnread} sin leer en ${res.checkedMailboxes} buzón/es, sin marcar nada como leído).`,
      );
      await loadMailboxes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error revisando los buzones');
    } finally {
      setRunningDigest(false);
    }
  }

  async function handleSendEmailToBacklog(item: MailboxDigestReport['items'][number]) {
    const key = `${item.mailboxId}-${item.uid}`;
    setBacklogBusyKey(key);
    setError(null);
    setFeedback(null);
    try {
      const res = await mailboxApi.sendToBacklog({
        title: (item.titleEs || item.subject).trim().slice(0, 180),
        mailbox_label: item.mailboxLabel,
        from: item.from,
        plain_summary_es: item.summaryEs,
        suggested_action_es: item.suggestedActionEs ?? null,
        category: item.category,
        kind: item.backlogKind ?? undefined,
        priority_score:
          typeof item.importanceScore === 'number'
            ? Math.max(10, Math.min(100, Math.round(item.importanceScore)))
            : undefined,
      });
      setBacklogSentKeys((prev) => ({ ...prev, [key]: true }));
      setFeedback(
        res.alreadyExisted
          ? `ℹ️ "${res.item.title}" ya estaba en tu Backlog (P${res.item.priority_score}).`
          : `📌 "${res.item.title}" añadido al Backlog (P${res.item.priority_score}).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar al Backlog');
    } finally {
      setBacklogBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {!encryptionConfigured && (
        <SurfaceCard className="border-amber-500/40 bg-amber-500/10 py-3 text-xs text-amber-800 dark:text-amber-200">
          <strong>Falta clave de cifrado:</strong> define <code>MAILBOX_ENCRYPTION_KEY</code> (32 bytes en hex, ej.{' '}
          <code>openssl rand -hex 32</code>) en las variables de entorno del servidor para poder guardar contraseñas IMAP cifradas.
        </SurfaceCard>
      )}

      {error && (
        <SurfaceCard className="border-red-500/30 bg-red-500/5 py-3 text-xs text-red-600 dark:text-red-400">
          {error}
        </SurfaceCard>
      )}
      {feedback && (
        <SurfaceCard className="border-emerald-500/30 bg-emerald-500/5 py-3 text-xs text-emerald-700 dark:text-emerald-400">
          {feedback}
        </SurfaceCard>
      )}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">Buzones de Correo IMAP ({mailboxes.length})</h2>
              <StatusBadge tone="success">
                <ShieldCheck className="mr-1 inline h-3 w-3" />
                Zero-Retention + peek
              </StatusBadge>
            </div>
            <p className="mt-1 text-xs text-fg-muted">
              Lectura solo-vista (<code>peek</code>) para el Briefing de las 08:30 y <code>/correo</code>. Jamás marca un correo como leído hasta que pulses el botón en Telegram.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mailboxes.some((m) => m.is_active) && (
              <>
                <ActionButton
                  variant="secondary"
                  loading={runningDigest}
                  onClick={() => void handleRunDigest(false)}
                >
                  <Mail className="h-4 w-4" />
                  Revisar ahora
                </ActionButton>
                <ActionButton
                  variant="secondary"
                  loading={runningDigest}
                  onClick={() => void handleRunDigest(true)}
                >
                  <Send className="h-4 w-4" />
                  Enviar a Telegram
                </ActionButton>
              </>
            )}
            <ActionButton
              onClick={() => {
                setEditing(null);
                setShowForm(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Añadir buzón
            </ActionButton>
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-fg-muted">Cargando buzones…</p>
        ) : mailboxes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-fg-muted">
            No hay buzones conectados todavía. Pulsa <strong className="text-fg">Añadir buzón</strong> para conectar tu Gmail o cualquier buzón IMAP.
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {mailboxes.map((box) => (
              <div
                key={box.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{box.label}</span>
                    <StatusBadge tone={box.is_active ? 'success' : 'neutral'}>
                      {box.is_active ? 'Activo' : 'Pausado'}
                    </StatusBadge>
                    <StatusBadge tone={box.include_in_briefing ? 'info' : 'neutral'}>
                      {box.include_in_briefing ? 'En briefing 08:30' : 'Solo manual'}
                    </StatusBadge>
                    <StatusBadge>{box.provider_preset}</StatusBadge>
                  </div>
                  <div className="truncate font-mono text-xs text-fg-muted">
                    {box.imap_user} · {box.imap_host}:{box.imap_port} ({box.folder})
                  </div>
                  {box.last_error ? (
                    <div className="text-xs text-red-600 dark:text-red-400">
                      ⚠️ {box.last_error}
                    </div>
                  ) : box.last_checked_at ? (
                    <div className="text-[11px] text-fg-muted">
                      Última comprobación: {new Date(box.last_checked_at).toLocaleString('es-ES')}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <ActionButton
                    variant="secondary"
                    loading={busyId === box.id}
                    onClick={() => void handleTest(box)}
                  >
                    <Plug className="h-3.5 w-3.5" />
                    Probar
                  </ActionButton>
                  <ActionButton
                    variant="secondary"
                    disabled={busyId === box.id}
                    onClick={() => void handleToggleBriefing(box)}
                  >
                    {box.include_in_briefing ? 'Quitar de 08:30' : 'Meter en 08:30'}
                  </ActionButton>
                  <ActionButton
                    variant="secondary"
                    disabled={busyId === box.id}
                    onClick={() => {
                      setEditing(box);
                      setShowForm(true);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </ActionButton>
                  <ActionButton
                    variant="secondary"
                    disabled={busyId === box.id}
                    onClick={() => void handleToggleActive(box)}
                  >
                    {box.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </ActionButton>
                  <ActionButton
                    variant="secondary"
                    disabled={busyId === box.id}
                    onClick={() => void handleDelete(box)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </ActionButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {showForm && (
        <RadarMailboxForm
          key={editing?.id ?? 'new'}
          editing={editing}
          encryptionConfigured={encryptionConfigured}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={async (msg) => {
            setShowForm(false);
            setEditing(null);
            setFeedback(msg);
            await loadMailboxes();
          }}
        />
      )}

      {digest && (
        <SurfaceCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Vista previa del último resumen (solo lectura)</h3>
              <p className="text-xs text-fg-muted">{digest.headlineEs}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <StatusBadge tone="danger">🔴 {digest.actionRequiredCount}</StatusBadge>
              <StatusBadge tone="info">🟡 {digest.informativeCount}</StatusBadge>
              <StatusBadge tone="neutral">⚪ {digest.noiseCount}</StatusBadge>
              {digest.llmModel && <StatusBadge>{digest.llmModel}</StatusBadge>}
            </div>
          </div>

          {digest.items.length > 0 && (
            <div className="divide-y divide-border rounded-lg border border-border">
              {digest.items.map((item) => {
                const key = `${item.mailboxId}-${item.uid}`;
                const displayTitle = item.titleEs || item.subject;
                const showRawSubject =
                  !item.isSensitiveAuth &&
                  item.titleEs &&
                  item.titleEs.trim().toLowerCase() !== item.subject.trim().toLowerCase();
                const inBacklog = Boolean(backlogSentKeys[key]);
                return (
                  <div
                    key={key}
                    className="flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>
                          {item.category === 'action_required'
                            ? '🔴'
                            : item.category === 'informative'
                              ? '🟡'
                              : '⚪'}
                        </span>
                        {typeof item.importanceScore === 'number' && (
                          <StatusBadge tone={importanceBadgeTone(item.importanceScore)}>
                            {Math.round(item.importanceScore)}/100
                          </StatusBadge>
                        )}
                        <span className="font-semibold text-fg">{displayTitle}</span>
                        <span className="text-fg-muted">— {item.from}</span>
                        <StatusBadge>{item.mailboxLabel}</StatusBadge>
                      </div>
                      {showRawSubject && (
                        <div className="truncate font-mono text-[11px] text-fg-muted">
                          Asunto original: {item.subject}
                        </div>
                      )}
                      <p className="text-fg">{item.summaryEs}</p>
                      {item.suggestedActionEs && (
                        <p className="font-medium text-amber-700 dark:text-amber-300">
                          👉 {item.suggestedActionEs}
                        </p>
                      )}
                    </div>

                    {!item.isSensitiveAuth && (
                      <ActionButton
                        variant="secondary"
                        disabled={inBacklog}
                        loading={backlogBusyKey === key}
                        onClick={() => void handleSendEmailToBacklog(item)}
                      >
                        {inBacklog ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            En Backlog
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            Al Backlog
                          </>
                        )}
                      </ActionButton>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SurfaceCard>
      )}
    </div>
  );
}
