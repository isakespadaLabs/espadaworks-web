/**
 * @file route.ts
 * @module auth
 * @tags @tag:api:route @tag:flow:auth @tag:data:auth
 * @summary Consulta de sesión activa en modo local (`GET /api/auth/me`) sin exponer el token JWT al navegador.
 */

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  isLocalAuthMode,
  isSecureCookieContext,
  LOCAL_SESSION_COOKIE_NAME,
} from '@/lib/auth/auth-mode';
import { verifyLocalBrainSession } from '@/lib/auth/local-session.server';

export async function GET(request: Request) {
  if (!isLocalAuthMode()) {
    return NextResponse.json(
      { ok: false, error: { code: 'LOCAL_AUTH_DISABLED', message: 'Modo local desactivado.' } },
      { status: 404 },
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json(
      { ok: true, data: { user: null } },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const check = await verifyLocalBrainSession(token);
  if (check.status === 'unavailable') {
    return NextResponse.json(
      { ok: false, error: { code: 'BRAIN_UNAVAILABLE', message: 'Brain API temporalmente no disponible.' } },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  if (check.status === 'unauthorized') {
    const response = NextResponse.json(
      { ok: true, data: { user: null } },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
    response.cookies.set(LOCAL_SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      secure: isSecureCookieContext(request.headers),
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return response;
  }

  return NextResponse.json(
    { ok: true, data: { user: check.user } },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
