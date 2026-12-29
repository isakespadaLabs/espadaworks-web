/**
 * @file robots.ts
 * @module app
 * @tags @tag:core:module @tag:flow:core @tag:data:core
 * @summary Módulo core (robots.ts)
 */

import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/brain', '/brain/', '/portal', '/portal/', '/login'],
      },
    ],
  };
}
