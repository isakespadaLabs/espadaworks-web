/**
 * @file route.ts
 * @module auth
 * @tags @tag:api:route @tag:flow:auth @tag:data:auth
 * @summary Cambio de contraseña en modo local (`POST /api/auth/change-password`) rotando la cookie `HttpOnly` con el nuevo JWT emitido por `labs-brain`.
 */

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServerBrainBaseUrl,
  isLocalAuthMode,
  isSecureCookieContext,
  LOCAL_SESSION_COOKIE_NAME,
} from '@/lib/auth/auth-mode';
import { computeSessionMaxAgeSeconds, isSameOriginRequest } from '@/lib/auth/local-session.server';

const changePasswordSchema = z.object({
  current_password: z.string().min(1).max(256),
  new_password: z.string().min(10, 'La nueva contraseña debe tener al menos 10 caracteres.').max(256),
});

export async function POST(request: Request) {
  if (!isLocalAuthMode()) {
    return NextResponse.json(
      { ok: false, error: { code: 'LOCAL_AUTH_DISABLED', message: 'El modo de acceso local no está activo.' } },
      { status: 404 },
    );
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: { code: 'CSRF_FORBIDDEN', message: 'Origen de solicitud no permitido.' } },
      { status: 403 },
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE_NAME)?.value?.trim();
  if (!token) {
    return NextResponse.json(
      { ok: false, error: { code: 'UNAUTHORIZED', message: 'Sesión no autenticada.' } },
      { status: 401 },
    );
  }

  let parsedBody: z.infer<typeof changePasswordSchema>;
  try {
    const raw = (await request.json()) as unknown;
    const result = changePasswordSchema.safeParse(raw);
    if (!result.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'INVALID_INPUT',
            message: result.error.issues[0]?.message ?? 'Datos inválidos.',
          },
        },
        { status: 400 },
      );
    }
    parsedBody = result.data;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: 'INVALID_JSON', message: 'Cuerpo JSON inválido.' } },
      { status: 400 },
    );
  }

  try {
    const upstream = await fetch(`${getServerBrainBaseUrl()}/api/v1/auth/change-password`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(parsedBody),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    const envelope = (await upstream.json().catch(() => null)) as {
      ok?: boolean;
      data?: { updated?: boolean; token?: string; expiresAt?: string };
      error?: { code?: string; message?: string };
    } | null;

    if (!upstream.ok || !envelope?.ok || !envelope.data?.updated) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: envelope?.error?.code ?? 'CHANGE_PASSWORD_FAILED',
            message: envelope?.error?.message ?? 'No se pudo cambiar la contraseña.',
          },
        },
        { status: upstream.ok ? 502 : upstream.status },
      );
    }

    const response = NextResponse.json(
      { ok: true, data: { updated: true, expiresAt: envelope.data.expiresAt } },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );

    if (envelope.data.token) {
      response.cookies.set(LOCAL_SESSION_COOKIE_NAME, envelope.data.token, {
        httpOnly: true,
        secure: isSecureCookieContext(request.headers),
        sameSite: 'lax',
        path: '/',
        maxAge: computeSessionMaxAgeSeconds(envelope.data.expiresAt),
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: 'BRAIN_UNREACHABLE', message: 'No se pudo conectar con Brain API.' } },
      { status: 502 },
    );
  }
}
