/**
 * @file route.ts
 * @module brain
 * @tags @tag:api:route @tag:flow:brain @tag:data:auth
 * @summary Proxy server-side same-origin (`/api/brain/*`) para modo local: inyecta `Authorization: Bearer` desde cookie `HttpOnly` con protección anti-SSRF y anti-CSRF.
 */

import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import {
  getServerBrainBaseUrl,
  isLocalAuthMode,
  LOCAL_SESSION_COOKIE_NAME,
} from '@/lib/auth/auth-mode';
import { isSameOriginRequest } from '@/lib/auth/local-session.server';

const UNSAFE_SEGMENT_RE = /[\0\r\n/\\]/;
const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
const NULL_BODY_STATUSES = new Set([101, 103, 204, 205, 304]);
const UPSTREAM_TIMEOUT_MS = 120_000;

interface ProxyRouteContext {
  params: Promise<{ path?: string[] }>;
}

function buildSafeUpstreamUrl(segments: string[], search: string): URL | null {
  if (segments.length < 3 || segments[0] !== 'api' || segments[1] !== 'v1') {
    return null;
  }
  if (segments[2]?.toLowerCase() === 'auth') {
    return null;
  }

  const encodedSegments: string[] = [];
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || UNSAFE_SEGMENT_RE.test(seg)) {
      return null;
    }
    const lower = seg.toLowerCase();
    if (lower.includes('%2e') || lower.includes('%2f') || lower.includes('%5c')) {
      return null;
    }
    encodedSegments.push(encodeURIComponent(seg));
  }

  const baseUrl = getServerBrainBaseUrl();
  try {
    const base = new URL(baseUrl);
    const target = new URL(`/${encodedSegments.join('/')}${search}`, `${base.origin}/`);
    if (target.origin !== base.origin || !target.pathname.startsWith('/api/v1/')) {
      return null;
    }
    return target;
  } catch {
    return null;
  }
}

async function handleProxy(request: NextRequest, context: ProxyRouteContext) {
  if (!isLocalAuthMode()) {
    return NextResponse.json(
      { ok: false, error: { code: 'LOCAL_AUTH_DISABLED', message: 'Proxy Brain solo activo en modo local.' } },
      { status: 404 },
    );
  }

  if (MUTATING_METHODS.has(request.method) && !isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: { code: 'CSRF_FORBIDDEN', message: 'Origen de solicitud no permitido.' } },
      { status: 403 },
    );
  }

  const { path: segments = [] } = await context.params;
  const upstreamUrl = buildSafeUpstreamUrl(segments, request.nextUrl.search);
  if (!upstreamUrl) {
    return NextResponse.json(
      { ok: false, error: { code: 'INVALID_PATH', message: 'Ruta de API no permitida.' } },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE_NAME)?.value?.trim();
  if (!token) {
    return NextResponse.json(
      { ok: false, error: { code: 'UNAUTHORIZED', message: 'Sesión no autenticada' } },
      { status: 401 },
    );
  }

  const forwardHeaders = new Headers({
    Authorization: `Bearer ${token}`,
  });
  const contentType = request.headers.get('content-type');
  if (contentType) forwardHeaders.set('Content-Type', contentType);
  const accept = request.headers.get('accept');
  if (accept) forwardHeaders.set('Accept', accept);
  const correlationId = request.headers.get('x-correlation-id');
  if (correlationId) forwardHeaders.set('X-Correlation-Id', correlationId);
  const origin = request.headers.get('origin');
  if (origin) forwardHeaders.set('Origin', origin);

  let bodyBuffer: ArrayBuffer | undefined;
  if (MUTATING_METHODS.has(request.method)) {
    const buf = await request.arrayBuffer();
    if (buf.byteLength > 0) {
      bodyBuffer = buf;
    } else {
      forwardHeaders.delete('Content-Type');
    }
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: request.method,
      headers: forwardHeaders,
      ...(bodyBuffer ? { body: bodyBuffer } : {}),
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (upstreamRes.status >= 300 && upstreamRes.status < 400 && upstreamRes.status !== 304) {
      return NextResponse.json(
        { ok: false, error: { code: 'UPSTREAM_REDIRECT', message: 'Redirección inesperada desde Brain API.' } },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const responseHeaders = new Headers({ 'Cache-Control': 'no-store' });
    const upstreamContentType = upstreamRes.headers.get('content-type');
    if (upstreamContentType) responseHeaders.set('Content-Type', upstreamContentType);
    const disposition = upstreamRes.headers.get('content-disposition');
    if (disposition) responseHeaders.set('Content-Disposition', disposition);
    const upstreamCorr = upstreamRes.headers.get('x-correlation-id');
    if (upstreamCorr) responseHeaders.set('X-Correlation-Id', upstreamCorr);

    if (NULL_BODY_STATUSES.has(upstreamRes.status)) {
      return new NextResponse(null, {
        status: upstreamRes.status,
        headers: responseHeaders,
      });
    }

    const payload = await upstreamRes.arrayBuffer();
    return new NextResponse(payload, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: 'BRAIN_UNREACHABLE', message: 'Error comunicando con Brain API.' } },
      { status: 502 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
