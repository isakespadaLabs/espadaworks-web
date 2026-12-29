/**
 * @file auth-mode.ts
 * @module auth
 * @tags @tag:core:module @tag:flow:auth @tag:data:auth
 * @summary Resolución dual de modo de autenticación (`supabase` | `local`) y helpers compartidos cliente/servidor para `labs-web`.
 */

export type WebAuthMode = 'supabase' | 'local';

export const LOCAL_SESSION_COOKIE_NAME = 'ew_brain_session';

let runtimeClientAuthMode: WebAuthMode | null = null;

export function nonEmptyEnv(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Sincroniza en navegador el `authMode` autoritativo inyectado por SSR (evita split-brain si
 * `AUTH_MODE` se configura en runtime sin reconstruir la imagen Docker).
 */
export function setRuntimeWebAuthMode(mode: WebAuthMode | undefined): void {
  if (typeof window !== 'undefined' && (mode === 'local' || mode === 'supabase')) {
    runtimeClientAuthMode = mode;
  }
}

export function getWebAuthMode(): WebAuthMode {
  if (typeof window !== 'undefined' && runtimeClientAuthMode) {
    return runtimeClientAuthMode;
  }

  const explicit = (
    nonEmptyEnv(process.env.NEXT_PUBLIC_AUTH_MODE) ??
    nonEmptyEnv(process.env.AUTH_MODE) ??
    ''
  ).toLowerCase();
  if (explicit === 'local') return 'local';
  if (explicit === 'supabase') return 'supabase';

  const hasSupabase = Boolean(
    nonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      nonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );
  return hasSupabase ? 'supabase' : 'local';
}

export function isLocalAuthMode(): boolean {
  return getWebAuthMode() === 'local';
}

export function getServerBrainBaseUrl(): string {
  const raw =
    nonEmptyEnv(process.env.BRAIN_API_URL) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_API_URL) ??
    'http://localhost:4000';
  return raw.replace(/\/+$/, '');
}

export function isSecureCookieContext(headers: Headers): boolean {
  const forwardedProto = nonEmptyEnv(headers.get('x-forwarded-proto')?.split(',')[0])?.toLowerCase();
  if (forwardedProto === 'https') return true;
  if (forwardedProto === 'http') return false;

  const host = (
    nonEmptyEnv(headers.get('x-forwarded-host')?.split(',')[0]) ??
    nonEmptyEnv(headers.get('host')?.split(',')[0]) ??
    ''
  ).toLowerCase();

  const isLocalHost =
    host === 'localhost' ||
    host.startsWith('localhost:') ||
    host === '127.0.0.1' ||
    host.startsWith('127.0.0.1:') ||
    host === '[::1]' ||
    host.startsWith('[::1]:');

  if (isLocalHost) return false;
  return process.env.NODE_ENV === 'production';
}
