/**
 * @file route.ts
 * @module auth
 * @tags @tag:api:route @tag:flow:auth @tag:data:auth
 * @summary Login local vía `labs-brain` (`POST /api/v1/auth/login`) emitiendo cookie `HttpOnly` `ew_brain_session` sin exponer el JWT al navegador.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServerBrainBaseUrl,
  isLocalAuthMode,
  isSecureCookieContext,
  LOCAL_SESSION_COOKIE_NAME,
} from '@/lib/auth/auth-mode';
import {
  computeSessionMaxAgeSeconds,
  extractForwardClientIp,
  isSameOriginRequest,
} from '@/lib/auth/local-session.server';

const loginRequestSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(256),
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

  let parsedBody: z.infer<typeof loginRequestSchema>;
  try {
    const raw = (await request.json()) as unknown;
    const result = loginRequestSchema.safeParse(raw);
    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_INPUT', message: 'Introduce un correo y contraseña válidos.' } },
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
    const clientIp = extractForwardClientIp(request.headers);
    const upstream = await fetch(`${getServerBrainBaseUrl()}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(clientIp ? { 'X-Forwarded-For': clientIp } : {}),
      },
      body: JSON.stringify(parsedBody),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    const envelope = (await upstream.json().catch(() => null)) as {
      ok?: boolean;
      data?: {
        token?: string;
        expiresAt?: string;
        user?: {
          userId?: string;
          email?: string;
          role?: string;
          fullName?: string;
          mustChangePassword?: boolean;
        };
      };
      error?: { code?: string; message?: string };
    } | null;

    if (!upstream.ok || !envelope?.ok || !envelope.data?.token || !envelope.data.user?.email) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: envelope?.error?.code ?? 'LOGIN_FAILED',
            message: envelope?.error?.message ?? 'Credenciales inválidas.',
          },
        },
        { status: upstream.ok ? 502 : upstream.status },
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        data: {
          user: {
            userId: envelope.data.user.userId,
            email: envelope.data.user.email,
            role: envelope.data.user.role === 'owner' ? 'owner' : 'client',
            ...(envelope.data.user.fullName ? { fullName: envelope.data.user.fullName } : {}),
            ...(envelope.data.user.mustChangePassword ? { mustChangePassword: true } : {}),
          },
          expiresAt: envelope.data.expiresAt,
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );

    response.cookies.set(LOCAL_SESSION_COOKIE_NAME, envelope.data.token, {
      httpOnly: true,
      secure: isSecureCookieContext(request.headers),
      sameSite: 'lax',
      path: '/',
      maxAge: computeSessionMaxAgeSeconds(envelope.data.expiresAt),
    });

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: 'BRAIN_UNREACHABLE', message: 'No se pudo conectar con Brain API.' } },
      { status: 502 },
    );
  }
}
