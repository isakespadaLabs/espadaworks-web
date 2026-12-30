/**
 * @file layout.tsx
 * @module app
 * @tags @tag:ui:screen @tag:flow:core @tag:data:core
 * @summary Componente core (layout.tsx)
 */

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { nonEmptyEnv } from '@/lib/auth/auth-mode';
import './globals.css';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export function generateMetadata(): Metadata {
  const edition = (
    nonEmptyEnv(process.env.BRAIN_EDITION) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_EDITION) ??
    'founder'
  ).toLowerCase();
  const brandName =
    nonEmptyEnv(process.env.BRAIN_BRAND_NAME) ??
    nonEmptyEnv(process.env.NEXT_PUBLIC_BRAIN_BRAND_NAME) ??
    'EspadaWorks';

  if (edition === 'client') {
    const title = `${brandName} — Brain Control`;
    const description = `Panel privado del Cerebro Vivo de ${brandName}.`;
    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: {
        title,
        description,
        siteName: brandName,
        locale: 'es_ES',
        type: 'website',
      },
    };
  }

  return {
    metadataBase: new URL('https://espadaworks.com'),
    title: 'EspadaWorks — Ingeniería Agéntica & Software Autónomo',
    description:
      'Estudio independiente de ingeniería agéntica, Venom y productos IA fundado por Isaac Espada.',
    openGraph: {
      title: 'EspadaWorks — Ingeniería Agéntica & Software Autónomo',
      description:
        'Fábrica autónoma multi-agente (Venom), pre-venta interactiva y productos IA fundado por Isaac Espada.',
      url: 'https://espadaworks.com',
      siteName: 'EspadaWorks',
      images: [{ url: '/brand/espadaworks-avatar-dark.jpg', width: 1024, height: 1024, alt: 'EspadaWorks' }],
      locale: 'es_ES',
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: 'EspadaWorks — Ingeniería Agéntica & Software Autónomo',
      description: 'Ingeniería agéntica de producción y Venom fundado por Isaac Espada.',
      images: ['/brand/espadaworks-avatar-dark.jpg'],
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
