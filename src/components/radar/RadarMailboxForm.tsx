/**
 * @file RadarMailboxForm.tsx
 * @module radar
 * @tags @tag:ui:form @tag:flow:mailbox-digest @tag:data:brain_mailboxes
 * @summary Formulario autoservicio para añadir o editar un buzón IMAP con presets (Gmail, Outlook, iCloud, Zoho, IMAP propio).
 */
'use client';

import { ExternalLink, HelpCircle, Lock, Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ActionButton } from '@/components/ui/ActionButton';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  mailboxApi,
  type MailboxPresetKey,
  type MailboxPublicView,
} from '@/lib/brain/mailbox.client';

interface ProviderPresetMeta {
  key: MailboxPresetKey;
  label: string;
  host: string;
  port: number;
  secure: boolean;
  appPasswordUrl: string | null;
  appPasswordLinkLabel: string;
  steps: string[];
}

const PRESETS: ProviderPresetMeta[] = [
  {
    key: 'gmail',
    label: 'Gmail',
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    appPasswordUrl: 'https://myaccount.google.com/apppasswords',
    appPasswordLinkLabel: 'Abrir Contraseñas de aplicación de Google',
    steps: [
      'Asegúrate de tener activada la verificación en 2 pasos en tu cuenta de Google.',
      'Entra en el enlace de Google, pon un nombre (ej. EspadaWorks Brain) y pulsa Crear.',
      'Copia las 16 letras y pégalas aquí SIN espacios (nunca uses tu contraseña normal).',
    ],
  },
  {
    key: 'outlook',
    label: 'Outlook / M365',
    host: 'outlook.office365.com',
    port: 993,
    secure: true,
    appPasswordUrl: 'https://account.live.com/proofs/manage/additional',
    appPasswordLinkLabel: 'Abrir Seguridad de Microsoft (App password)',
    steps: [
      'Activa la verificación en dos pasos en tu cuenta Microsoft.',
      'En "Contraseñas de aplicación", pulsa "Crear una nueva contraseña de aplicación".',
      'Pega la clave generada aquí (en Microsoft 365 corporativo, verifica que IMAP esté habilitado).',
    ],
  },
  {
    key: 'icloud',
    label: 'iCloud',
    host: 'imap.mail.me.com',
    port: 993,
    secure: true,
    appPasswordUrl: 'https://account.apple.com/account/manage',
    appPasswordLinkLabel: 'Abrir Apple Account (Contraseñas específicas)',
    steps: [
      'Inicia sesión en Apple Account → Inicio de sesión y seguridad → Contraseñas específicas de la app.',
      'Pulsa "Generar una contraseña específica de la app" y ponle nombre (ej. EspadaWorks Brain).',
      'Pega aquí la contraseña generada y usa tu email completo de iCloud como usuario.',
    ],
  },
  {
    key: 'zoho',
    label: 'Zoho',
    host: 'imap.zoho.eu',
    port: 993,
    secure: true,
    appPasswordUrl: 'https://accounts.zoho.eu/home#security/security_pwd',
    appPasswordLinkLabel: 'Abrir Zoho Security (App Passwords)',
    steps: [
      'Activa acceso IMAP en Zoho Mail → Configuración → Correo → IMAP.',
      'Entra en Zoho Accounts → Seguridad → Contraseñas específicas de aplicación y genera una nueva.',
      'Si tu cuenta es de Zoho US (.com), cambia el servidor a imap.zoho.com.',
    ],
  },
  {
    key: 'custom',
    label: 'IMAP propio',
    host: '',
    port: 993,
    secure: true,
    appPasswordUrl: null,
    appPasswordLinkLabel: '',
    steps: [
      'Consulta en el panel de tu proveedor de correo/hosting el servidor IMAP (ej. mail.tudominio.com) y puerto TLS (normalmente 993).',
      'Usa una contraseña de aplicación o dedicada para IMAP siempre que tu proveedor la soporte.',
    ],
  },
];

interface RadarMailboxFormProps {
  editing: MailboxPublicView | null;
  encryptionConfigured: boolean;
  onSaved: (message: string) => Promise<void>;
  onCancel: () => void;
}

export function RadarMailboxForm({
  editing,
  encryptionConfigured,
  onSaved,
  onCancel,
}: RadarMailboxFormProps) {
  const [preset, setPreset] = useState<MailboxPresetKey>(editing?.provider_preset ?? 'gmail');
  const [label, setLabel] = useState(editing?.label ?? '');
  const [host, setHost] = useState(editing?.imap_host ?? 'imap.gmail.com');
  const [port, setPort] = useState(String(editing?.imap_port ?? 993));
  const [secure, setSecure] = useState(editing?.imap_secure ?? true);
  const [user, setUser] = useState(editing?.imap_user ?? '');
  const [password, setPassword] = useState('');
  const [folder, setFolder] = useState(editing?.folder ?? 'INBOX');
  const [maxEmails, setMaxEmails] = useState(String(editing?.max_emails_per_digest ?? 20));
  const [includeInBriefing, setIncludeInBriefing] = useState(editing?.include_in_briefing ?? true);
  const [showHelp, setShowHelp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePreset = PRESETS.find((p) => p.key === preset) ?? PRESETS[0]!;

  function handleSelectPreset(key: MailboxPresetKey) {
    setPreset(key);
    const p = PRESETS.find((item) => item.key === key);
    if (p && key !== 'custom') {
      setHost(p.host);
      setPort(String(p.port));
      setSecure(p.secure);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!label.trim() || !host.trim() || !user.trim()) return;
    if (!editing && password.trim().length < 4) {
      setError('Introduce la Contraseña de Aplicación (mínimo 4 caracteres).');
      return;
    }
    if (editing && password.trim().length > 0 && password.trim().length < 4) {
      setError('La nueva contraseña debe tener al menos 4 caracteres (o déjala vacía para conservar la actual).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const parsedPort = Math.min(65535, Math.max(1, Number.parseInt(port, 10) || 993));
      const parsedMax = Math.min(50, Math.max(1, Number.parseInt(maxEmails, 10) || 20));
      if (editing) {
        await mailboxApi.update(editing.id, {
          label: label.trim(),
          provider_preset: preset,
          imap_host: host.trim(),
          imap_port: parsedPort,
          imap_secure: secure,
          imap_user: user.trim(),
          folder: folder.trim() || 'INBOX',
          max_emails_per_digest: parsedMax,
          include_in_briefing: includeInBriefing,
          ...(password.trim() ? { password: password.trim() } : {}),
        });
        await onSaved(`Buzón "${label.trim()}" actualizado.`);
      } else {
        await mailboxApi.create({
          label: label.trim(),
          provider_preset: preset,
          imap_host: host.trim(),
          imap_port: parsedPort,
          imap_secure: secure,
          imap_user: user.trim(),
          password: password.trim(),
          folder: folder.trim() || 'INBOX',
          max_emails_per_digest: parsedMax,
          is_active: true,
          include_in_briefing: includeInBriefing,
        });
        await onSaved(`Buzón "${label.trim()}" añadido y cifrado con AES-256-GCM.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el buzón');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SurfaceCard className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">
            {editing ? `Editar buzón: ${editing.label}` : 'Conectar nuevo buzón IMAP'}
          </h3>
          <p className="mt-0.5 text-xs text-fg-muted">
            La contraseña se cifra con AES-256-GCM antes de guardarse, jamás sale de la API ni entra en los backups.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted hover:text-fg"
          aria-label="Cerrar formulario"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => handleSelectPreset(p.key)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              preset === p.key
                ? 'border-accent bg-accent text-accent-fg'
                : 'border-border bg-surface text-fg-muted hover:text-fg'
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          className="ml-auto inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          ¿Cómo sacar la Contraseña de Aplicación?
        </button>
      </div>

      {showHelp && (
        <div className="rounded-lg border border-border bg-surface-muted/60 p-3 text-xs leading-relaxed text-fg-muted">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-fg">Guía rápida ({activePreset.label}):</p>
            {activePreset.appPasswordUrl && (
              <a
                href={activePreset.appPasswordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-2 hover:opacity-80"
              >
                {activePreset.appPasswordLinkLabel}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4">
            {activePreset.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-fg-muted">Nombre del buzón</span>
          <input
            type="text"
            required
            placeholder="Ej. Trabajo, Facturación, Personal"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-fg-muted">Email / Usuario IMAP</span>
          <input
            type="text"
            required
            placeholder="tu@correo.com"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-fg-muted">Servidor IMAP</span>
          <input
            type="text"
            required
            placeholder="imap.gmail.com"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-fg"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-fg-muted">Puerto</span>
            <input
              type="number"
              min={1}
              max={65535}
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-fg"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-fg-muted">Carpeta</span>
            <input
              type="text"
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-fg"
            />
          </label>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-fg-muted">
            <label htmlFor="mailbox-app-password" className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3" />
              Contraseña de aplicación {editing ? '(opcional: vacía para conservar)' : ''}
            </label>
            {activePreset.appPasswordUrl && (
              <a
                href={activePreset.appPasswordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-2 hover:opacity-80"
              >
                Sacar clave ({activePreset.label})
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <input
            id="mailbox-app-password"
            type="password"
            autoComplete="new-password"
            required={!editing}
            placeholder={editing ? '••••••••••••••••' : 'Sin espacios (ej. abcdxxxx...)'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-fg"
          />
        </div>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-fg-muted">Máx. correos por resumen (1-50)</span>
          <input
            type="number"
            min={1}
            max={50}
            value={maxEmails}
            onChange={(e) => setMaxEmails(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-fg"
          />
        </label>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs md:col-span-2">
          <label className="inline-flex items-center gap-2 text-fg">
            <input
              type="checkbox"
              checked={includeInBriefing}
              onChange={(e) => setIncludeInBriefing(e.target.checked)}
              className="rounded border-border"
            />
            Incluir en el Briefing matinal (08:30)
          </label>
          <label className="inline-flex items-center gap-2 text-fg-muted">
            <input
              type="checkbox"
              checked={secure}
              onChange={(e) => setSecure(e.target.checked)}
              className="rounded border-border"
            />
            TLS directo (puerto 993 recomendado)
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 md:col-span-2">
          <ActionButton type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </ActionButton>
          <ActionButton type="submit" loading={saving} disabled={!encryptionConfigured}>
            <Save className="h-4 w-4" />
            {editing ? 'Guardar cambios' : 'Guardar buzón cifrado'}
          </ActionButton>
        </div>
      </form>
    </SurfaceCard>
  );
}
