/**
 * @file page.tsx
 * @module inbox
 * @tags @tag:ui:screen @tag:flow:inbox @tag:data:inbox
 * @summary Componente de inbox (page.tsx)
 */

import { AnalysisDetailPage } from '@/components/inbox/AnalysisDetailPage';

export default async function BrainAnalysisDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AnalysisDetailPage id={id} />;
}
