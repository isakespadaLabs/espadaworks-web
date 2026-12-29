/**
 * @file route.ts
 * @module auth
 * @tags @tag:api:route @tag:flow:auth @tag:data:auth
 * @summary Registro de clientes en modo local (`POST /api/auth/signup`, solo Founder Edition) emitiendo cookie `HttpOnly` `ew_brain_session`.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServerBrainBaseUrl,
  isLocalAuthMode,
  isSecureCookieContext,
  LOCAL_SESSION_COOKIE_NAME,
  nonEmptyEnv,
} from '@/lib/auth/auth-mode';
import {
  computeSessionMaxAgeSeconds,
  extractForwardClientIp,
  isSameOriginRequest,
} from '@/lib/auth/local-session.server';

const signupRequestSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(256),
  full_name: z.string().trim().min(1, 'Introduce tu nombre completo.').max(120),
});

export async function POST(request: Request) {
  if (!isLocalAuthMode()) {
    return NextResponse.json(
      { ok: false, error: { code: 'LOCAL_AUTH_DISABLED', message: 'El modo de acceso local no está activo.' } },
      { status: 404 },
    );
  }

  const edition = (
    nonEmptyEnv(process.env.BRAIN_EDITION) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_EDITION) ??
    'founder'
  ).toLowerCase();
  if (edition === 'client') {
    return NextResponse.json(
      { ok: false, error: { code: 'SIGNUP_DISABLED', message: 'El registro público está desactivado en esta instancia.' } },
      { status: 403 },
    );
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: { code: 'CSRF_FORBIDDEN', message: 'Origen de solicitud no permitido.' } },
      { status: 403 },
    );
  }

  let parsedBody: z.infer<typeof signupRequestSchema>;
  try {
    const raw = (await request.json()) as unknown;
    const result = signupRequestSchema.safeParse(raw);
    if (!result.success) {
      const msg = result.error.issues[0]?.message ?? 'Datos de registro inválidos.';
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_INPUT', message: msg } },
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
    const upstream = await fetch(`${getServerBrainBaseUrl()}/api/v1/auth/signup`, {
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
        user?: { userId?: string; email?: string; role?: string; fullName?: string };
      };
      error?: { code?: string; message?: string };
    } | null;

    if (!upstream.ok || !envelope?.ok || !envelope.data?.token || !envelope.data.user?.email) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: envelope?.error?.code ?? 'SIGNUP_FAILED',
            message: envelope?.error?.message ?? 'No se pudo completar el registro.',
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
          },
          expiresAt: envelope.data.expiresAt,
        },
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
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
