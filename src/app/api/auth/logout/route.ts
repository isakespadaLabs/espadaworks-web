/**
 * @file route.ts
 * @module auth
 * @tags @tag:api:route @tag:flow:auth @tag:data:auth
 * @summary Cierre de sesión local eliminando la cookie `HttpOnly` `ew_brain_session`.
 */

import { NextResponse } from 'next/server';
import { isSecureCookieContext, LOCAL_SESSION_COOKIE_NAME } from '@/lib/auth/auth-mode';
import { isSameOriginRequest } from '@/lib/auth/local-session.server';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: { code: 'CSRF_FORBIDDEN', message: 'Origen de solicitud no permitido.' } },
      { status: 403 },
    );
  }

  const response = NextResponse.json(
    { ok: true, data: { loggedOut: true } },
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
