/**
 * @file page.tsx
 * @module assets
 * @tags @tag:ui:screen @tag:flow:assets @tag:data:assets
 * @summary Componente de assets (page.tsx)
 */

import { AssetDetailPage } from '@/components/assets/AssetDetailPage';

export default async function BrainAssetDetailRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AssetDetailPage slug={slug} />;
}
