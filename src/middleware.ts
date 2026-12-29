/**
 * @file middleware.ts
 * @module auth
 * @tags @tag:core:module @tag:flow:auth @tag:data:auth
 * @summary Módulo de auth (middleware.ts)
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

interface CookieToSet {
  name: string;
  value: string;
  options?: CookieOptions;
}

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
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

  const path = request.nextUrl.pathname;
  const isClientEdition =
    (process.env.BRAIN_EDITION ?? process.env.NEXT_PUBLIC_BRAIN_EDITION ?? 'founder')
      .trim()
      .toLowerCase() === 'client';
  const clientBlockedPrefixes = [
    '/portal',
    '/preview',
    '/brain/assets',
    '/brain/inbox',
    '/brain/radar',
    '/brain/clients',
    '/brain/presales',
    '/brain/jobs',
  ];
  const isClientBlockedPath =
    isClientEdition &&
    clientBlockedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

  if ((path.startsWith('/brain') || path.startsWith('/portal') || isClientBlockedPath) && !user) {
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
