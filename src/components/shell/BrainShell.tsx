/**
 * @file BrainShell.tsx
 * @module shell
 * @tags @tag:ui:modal @tag:flow:brain-navigation @tag:data:profiles
 * @summary Shell privado de navegación para /brain adaptable a Founder Edition y Client Edition (Anillo 3).
 */
'use client';

import {
  Activity,
  Clapperboard,
  ClipboardList,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  Inbox,
  ListChecks,
  LogOut,
  Mail,
  Mic,
  Phone,
  Radar,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { EspadaWorksLogo } from '@/components/ui/EspadaWorksLogo';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { brainApi } from '@/lib/brain/brain.client';
import { getWebAuthMode, setRuntimeWebAuthMode, type WebAuthMode } from '@/lib/auth/auth-mode';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

interface BrainShellProps {
  ownerEmail: string;
  initialEdition?: 'founder' | 'client';
  initialBrandName?: string;
  authMode?: WebAuthMode;
  children: ReactNode;
}

const CORE_DEFAULT_MODULES = ['assistant', 'backlog', 'assets', 'mailbox', 'skills', 'mcp', 'feedback', 'security'];
const FOUNDER_DEFAULT_MODULES = [
  ...CORE_DEFAULT_MODULES,
  'analyzer',
  'radar',
  'presales',
  'portal',
  'coolify',
  'evals',
  'jobs',
  'studio',
];

const allNavItems = [
  { href: '/brain', label: 'Dashboard', icon: Activity, moduleKey: null },
  { href: '/brain/assistant', label: 'Voz / Asistente', icon: Mic, moduleKey: 'assistant' },
  { href: '/brain/studio', label: 'Estudio Vídeo', icon: Clapperboard, moduleKey: 'studio' },
  { href: '/brain/mailboxes', label: 'Correo IMAP', icon: Mail, moduleKey: 'mailbox' },
  { href: '/brain/backlog', label: 'Backlog', icon: ClipboardList, moduleKey: 'backlog' },
  { href: '/brain/inbox', label: 'Inbox URLs', icon: Inbox, moduleKey: 'analyzer' },
  { href: '/brain/radar', label: 'Radar 24/7', icon: Radar, moduleKey: 'radar' },
  { href: '/brain/clients', label: 'Clientes / Portal', icon: Users, moduleKey: 'portal' },
  { href: '/brain/presales', label: 'Pre-venta IA', icon: Sparkles, moduleKey: 'presales' },
  { href: '/brain/assets', label: 'Activos y Memoria', icon: Database, moduleKey: 'assets' },
  { href: '/brain/jobs', label: 'Cola de Jobs', icon: ListChecks, moduleKey: 'jobs' },
];

const upcomingNav = [{ label: 'Teléfono Live', capa: 'Capa 5b', icon: Phone }];

function safeExternalHttpUrl(raw: string | null | undefined): string | null {
  const clean = (raw ?? '').trim();
  if (!clean) return null;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function BrainShell({
  ownerEmail,
  initialEdition = 'founder',
  initialBrandName = 'EspadaWorks',
  authMode,
  children,
}: BrainShellProps) {
  setRuntimeWebAuthMode(authMode);
  const pathname = usePathname();
  const router = useRouter();
  const [edition, setEdition] = useState<'founder' | 'client'>(initialEdition);
  const [brandName, setBrandName] = useState<string>(initialBrandName);
  const [enabledModules, setEnabledModules] = useState<string[]>(
    initialEdition === 'client' ? CORE_DEFAULT_MODULES : FOUNDER_DEFAULT_MODULES,
  );
  const [venomMonitorUrl, setVenomMonitorUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    brainApi
      .getSystemCapabilities()
      .then((caps) => {
        if (!active) return;
        setEdition(caps.edition);
        if (caps.brandName.trim()) setBrandName(caps.brandName.trim());
        if (caps.enabledModules.length > 0) setEnabledModules(caps.enabledModules);
        setVenomMonitorUrl(safeExternalHttpUrl(caps.venomMonitorUrl));
      })
      .catch(() => {
        // Fallback seguro a la configuración inicial de entorno
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleNav = useMemo(() => {
    const enabledSet = new Set(enabledModules);
    return allNavItems.filter((item) => !item.moduleKey || enabledSet.has(item.moduleKey));
  }, [enabledModules]);

  async function handleSignOut() {
    if ((authMode ?? getWebAuthMode()) === 'local') {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } else {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface p-4 md:flex">
        <Link href="/brain" className="mb-6 flex items-center gap-2.5 px-2 py-1 font-semibold">
          <EspadaWorksLogo className="h-8 w-8" />
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm">{brandName}</div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-fg-muted">
              <span>Brain Control</span>
              {edition === 'client' && <StatusBadge tone="info">Client</StatusBadge>}
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/brain'
                ? pathname === '/brain'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive
                    ? 'bg-accent text-accent-fg'
                    : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          {venomMonitorUrl && (
            <div className="pt-3">
              <a
                href={venomMonitorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border border-border bg-bg px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-muted"
              >
                <span className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 text-accent" />
                  Cristal 3D Venom
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-fg-muted" />
              </a>
            </div>
          )}

          {edition !== 'client' && (
            <div className="pt-5">
              <div className="px-3 pb-2 font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                Próximas Capas
              </div>
              {upcomingNav.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-fg-muted/60"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    <StatusBadge>{item.capa}</StatusBadge>
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        <div className="border-t border-border pt-3">
          {edition !== 'client' && (
            <Link
              href="/"
              className="mb-3 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-fg-muted transition hover:bg-surface-muted hover:text-fg"
            >
              <Globe className="h-3.5 w-3.5" />
              Volver a la web
            </Link>
          )}
          <div className="truncate px-2 text-xs text-fg-muted" title={ownerEmail}>
            {ownerEmail}
          </div>
          <div className="mt-3 flex items-center justify-between px-1">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-fg-muted transition hover:bg-surface-muted hover:text-fg"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <header className="border-b border-border bg-surface md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/brain" className="flex items-center gap-2 text-sm font-semibold">
              <EspadaWorksLogo className="h-7 w-7" />
              <span className="truncate">{brandName}</span>
            </Link>
            <div className="flex items-center gap-2">
              {edition !== 'client' && (
                <Link
                  href="/"
                  aria-label="Volver a la web"
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-xs text-fg-muted hover:text-fg"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Web</span>
                </Link>
              )}
              <ThemeToggleButton />
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Cerrar sesión"
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-xs text-fg-muted"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <nav className="flex items-center gap-1.5 overflow-x-auto border-t border-border/60 px-3 py-2">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/brain' ? pathname === '/brain' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                    isActive
                      ? 'bg-accent text-accent-fg'
                      : 'bg-bg text-fg-muted hover:text-fg',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
            {venomMonitorUrl && (
              <a
                href={venomMonitorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-bg px-2.5 py-1.5 text-xs font-medium text-fg"
              >
                <Cpu className="h-3.5 w-3.5 text-accent" />
                Cristal 3D
                <ExternalLink className="h-3 w-3 text-fg-muted" />
              </a>
            )}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
