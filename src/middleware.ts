/**
 * @file middleware.ts
 * @module auth
 * @tags @tag:core:module @tag:flow:auth @tag:data:auth
 * @summary Módulo de auth (middleware.ts)
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  isLocalAuthMode,
  isSecureCookieContext,
  LOCAL_SESSION_COOKIE_NAME,
  nonEmptyEnv,
} from '@/lib/auth/auth-mode';

interface CookieToSet {
  name: string;
  value: string;
  options?: CookieOptions;
}

const CLIENT_BLOCKED_PREFIXES = [
  '/portal',
  '/preview',
  '/brain/assets',
  '/brain/inbox',
  '/brain/radar',
  '/brain/clients',
  '/brain/presales',
  '/brain/jobs',
];

const CANONICAL_B64URL_RE = /^[A-Za-z0-9_-]+$/;

/**
 * Validación ligera de formato y expiración de cookie JWT en Edge Middleware.
 * Nunca sustituye la verificación criptográfica HMAC-SHA256 que realizan SSR (`getOwnerSession`) y `labs-brain`.
 */
function hasUnexpiredJwtShape(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return false;
  const [headerPart, payloadPart, sigPart] = parts as [string, string, string];
  if (
    !CANONICAL_B64URL_RE.test(headerPart) ||
    !CANONICAL_B64URL_RE.test(payloadPart) ||
    !CANONICAL_B64URL_RE.test(sigPart)
  ) {
    return false;
  }
  try {
    const padLen = (4 - (payloadPart.length % 4)) % 4;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    const payload = JSON.parse(atob(base64)) as { exp?: unknown; sub?: unknown };
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return false;
    return payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isClientEdition =
    (
      nonEmptyEnv(process.env.BRAIN_EDITION) ??
      nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_EDITION) ??
      'founder'
    ).toLowerCase() === 'client';
  const isClientBlockedPath =
    isClientEdition &&
    CLIENT_BLOCKED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  const isProtectedPath = path.startsWith('/brain') || path.startsWith('/portal') || isClientBlockedPath;

  if (isLocalAuthMode()) {
    const rawCookie = request.cookies.get(LOCAL_SESSION_COOKIE_NAME)?.value;
    const hasSession = hasUnexpiredJwtShape(rawCookie);

    if (isProtectedPath && !hasSession) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('next', isClientBlockedPath ? '/brain' : path);
      const redirectRes = NextResponse.redirect(loginUrl);
      if (rawCookie) {
        redirectRes.cookies.set(LOCAL_SESSION_COOKIE_NAME, '', {
          httpOnly: true,
          secure: isSecureCookieContext(request.headers),
          sameSite: 'lax',
          path: '/',
          maxAge: 0,
        });
      }
      return redirectRes;
    }

    if (isClientBlockedPath && hasSession) {
      const brainUrl = request.nextUrl.clone();
      brainUrl.pathname = '/brain';
      brainUrl.search = '';
      return NextResponse.redirect(brainUrl);
    }

    return NextResponse.next();
  }

  const url = nonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = nonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (!url || !anonKey) {
    if (isProtectedPath) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('next', isClientBlockedPath ? '/brain' : path);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtectedPath && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', isClientBlockedPath ? '/brain' : path);
    return NextResponse.redirect(loginUrl);
  }

  if (isClientBlockedPath && user) {
    const brainUrl = request.nextUrl.clone();
    brainUrl.pathname = '/brain';
    brainUrl.search = '';
    return NextResponse.redirect(brainUrl);
  }

  return response;
}

export const config = {
  matcher: ['/brain/:path*', '/portal/:path*', '/preview/:path*', '/login'],
};
