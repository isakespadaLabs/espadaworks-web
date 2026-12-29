/**
 * @file brain.http.ts
 * @module brain
 * @tags @tag:core:module @tag:flow:brain @tag:data:brain
 * @summary Módulo de brain (brain.http.ts)
 */

import type { z } from 'zod';
import { isLocalAuthMode, nonEmptyEnv } from '../auth/auth-mode';
import { createBrowserSupabaseClient } from '../supabase/client';

export function getBrainBaseUrl(): string {
  const base = nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_API_URL) ?? 'http://localhost:4000';
  return base.replace(/\/+$/, '');
}

export function redirectToLoginOnExpiredSession(): void {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/login')) return;
  const next = encodeURIComponent(`${window.location.pathname}${window.location.search}`);
  window.location.assign(`/login?error=forbidden&next=${next}`);
}

async function getAccessToken(): Promise<string> {
  const supabase = createBrowserSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sesión no autenticada');
  }
  return session.access_token;
}

export async function brainRequest<TSchema extends z.ZodTypeAny>(
  path: string,
  schema: TSchema,
  init?: RequestInit,
): Promise<z.infer<TSchema>> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const localMode = isLocalAuthMode();
  let response: Response;

  if (localMode) {
    const headers: Record<string, string> = {
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers as Record<string, string> | undefined),
    };
    response = await fetch(`/api/brain${normalizedPath}`, {
      ...init,
      credentials: 'same-origin',
      headers,
    });
  } else {
    const token = await getAccessToken();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    };

    response = await fetch(`${getBrainBaseUrl()}${normalizedPath}`, {
      ...init,
      headers: {
        ...headers,
        ...(init?.headers as Record<string, string> | undefined),
      },
    });
  }

  let envelope: { ok?: boolean; data?: unknown; error?: { code?: string; message?: string } } | null = null;
  const rawText = await response.text();
  if (rawText) {
    try {
      const parsed: unknown = JSON.parse(rawText);
      if (parsed && typeof parsed === 'object') {
        envelope = parsed as { ok?: boolean; data?: unknown; error?: { code?: string; message?: string } };
      }
    } catch {
      envelope = null;
    }
  }

  if (response.status === 401 && localMode) {
    redirectToLoginOnExpiredSession();
  }

  if (!response.ok || !envelope?.ok) {
    throw new Error(envelope?.error?.message ?? `Brain API error (${response.status})`);
  }

  return schema.parse(envelope.data);
}
