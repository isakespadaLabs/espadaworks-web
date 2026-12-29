/**
 * @file local-session.server.ts
 * @module auth
 * @tags @tag:core:module @tag:flow:auth @tag:data:auth
 * @summary Verificación server-side de sesión JWT local contra `labs-brain` y utilidades de cookies `HttpOnly` / protección CSRF same-origin.
 */

import { getServerBrainBaseUrl, nonEmptyEnv } from './auth-mode';

export interface LocalSessionUser {
  userId: string;
  email: string;
  role: 'owner' | 'client';
  fullName?: string;
}

export type LocalSessionCheckResult =
  | { status: 'ok'; user: LocalSessionUser }
  | { status: 'unauthorized' }
  | { status: 'unavailable' };

const MIN_SESSION_MAX_AGE_SEC = 300;
const DEFAULT_SESSION_MAX_AGE_SEC = 7 * 24 * 3600;
const MAX_SESSION_MAX_AGE_SEC = 30 * 24 * 3600;
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^[0-9a-f:]{2,45}$/i;

export function computeSessionMaxAgeSeconds(expiresAtIso: string | undefined): number {
  if (!expiresAtIso) return DEFAULT_SESSION_MAX_AGE_SEC;
  const expiresMs = Date.parse(expiresAtIso);
  if (Number.isNaN(expiresMs)) return DEFAULT_SESSION_MAX_AGE_SEC;
  const remainingSec = Math.floor((expiresMs - Date.now()) / 1000);
  if (remainingSec < MIN_SESSION_MAX_AGE_SEC) return MIN_SESSION_MAX_AGE_SEC;
  return Math.min(remainingSec, MAX_SESSION_MAX_AGE_SEC);
}

function normalizeHostForScheme(rawHost: string, protocol: string): string {
  const host = rawHost.trim().toLowerCase();
  if (protocol === 'https:' && host.endsWith(':443')) return host.slice(0, -4);
  if (protocol === 'http:' && host.endsWith(':80')) return host.slice(0, -3);
  return host;
}

/**
 * Defensa CSRF same-origin para rutas mutantes autenticadas por cookie `HttpOnly`.
 * Normaliza puertos por defecto (`:443`/`:80`) y valida esquema + host frente a reverse proxies.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = nonEmptyEnv(request.headers.get('sec-fetch-site'))?.toLowerCase();
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }

  const rawHost =
    nonEmptyEnv(request.headers.get('x-forwarded-host')?.split(',')[0]) ??
    nonEmptyEnv(request.headers.get('host')?.split(',')[0]);
  if (!rawHost) return false;

  const forwardedProto = nonEmptyEnv(request.headers.get('x-forwarded-proto')?.split(',')[0])?.toLowerCase();
  const expectedProto =
    forwardedProto === 'https'
      ? 'https:'
      : forwardedProto === 'http'
        ? 'http:'
        : null;

  const matchesOriginUrl = (candidateUrl: URL): boolean => {
    if (candidateUrl.protocol !== 'https:' && candidateUrl.protocol !== 'http:') return false;
    if (expectedProto && candidateUrl.protocol !== expectedProto) return false;
    const expectedHost = normalizeHostForScheme(rawHost, candidateUrl.protocol);
    const candidateHost = normalizeHostForScheme(candidateUrl.host, candidateUrl.protocol);
    return candidateHost === expectedHost;
  };

  const originHeader = nonEmptyEnv(request.headers.get('origin'));
  if (originHeader) {
    try {
      return matchesOriginUrl(new URL(originHeader));
    } catch {
      return false;
    }
  }

  const refererHeader = nonEmptyEnv(request.headers.get('referer'));
  if (refererHeader) {
    try {
      return matchesOriginUrl(new URL(refererHeader));
    } catch {
      return false;
    }
  }

  return fetchSite === 'same-origin';
}

export async function verifyLocalBrainSession(token: string): Promise<LocalSessionCheckResult> {
  const cleanToken = token.trim();
  if (!cleanToken) return { status: 'unauthorized' };

  try {
    const response = await fetch(`${getServerBrainBaseUrl()}/api/v1/auth/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (response.status === 401 || response.status === 403) {
      return { status: 'unauthorized' };
    }
    if (!response.ok) {
      return { status: 'unavailable' };
    }
    const envelope = (await response.json().catch(() => null)) as {
      ok?: boolean;
      data?: { user?: { userId?: string; email?: string; role?: string; fullName?: string } };
    } | null;
    const user = envelope?.data?.user;
    if (!envelope?.ok || !user?.userId || !user?.email) {
      return { status: 'unavailable' };
    }

    return {
      status: 'ok',
      user: {
        userId: user.userId,
        email: user.email,
        role: user.role === 'owner' ? 'owner' : 'client',
        ...(user.fullName ? { fullName: user.fullName } : {}),
      },
    };
  } catch {
    return { status: 'unavailable' };
  }
}

export async function fetchLocalBrainSession(token: string): Promise<LocalSessionUser | null> {
  const result = await verifyLocalBrainSession(token);
  return result.status === 'ok' ? result.user : null;
}

export interface LocalAuthStatusInfo {
  hasOwner: boolean;
  needsOwnerSetup: boolean;
  signupAllowed: boolean;
}

export async function fetchLocalAuthStatus(): Promise<LocalAuthStatusInfo | null> {
  try {
    const response = await fetch(`${getServerBrainBaseUrl()}/api/v1/auth/status`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const envelope = (await response.json().catch(() => null)) as {
      ok?: boolean;
      data?: { hasOwner?: boolean; needsOwnerSetup?: boolean; signupAllowed?: boolean };
    } | null;
    if (!envelope?.ok || !envelope.data) return null;
    return {
      hasOwner: Boolean(envelope.data.hasOwner),
      needsOwnerSetup: Boolean(envelope.data.needsOwnerSetup),
      signupAllowed: Boolean(envelope.data.signupAllowed),
    };
  } catch {
    return null;
  }
}

function isValidIpLiteral(candidate: string | undefined): candidate is string {
  if (!candidate || candidate.length > 45) return false;
  return IPV4_RE.test(candidate) || (candidate.includes(':') && IPV6_RE.test(candidate));
}

/**
 * Extrae únicamente la IP del último salto añadido por el proxy inverso (Traefik/Coolify:
 * `x-real-ip` o último elemento de `x-forwarded-for`), nunca cabeceras spoofables por el cliente.
 */
export function extractForwardClientIp(headers: Headers): string | null {
  const realIp = nonEmptyEnv(headers.get('x-real-ip'));
  if (isValidIpLiteral(realIp)) return realIp;

  const xffParts = (headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const rightmost = xffParts[xffParts.length - 1];
  return isValidIpLiteral(rightmost) ? rightmost : null;
}
