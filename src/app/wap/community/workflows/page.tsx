import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommunityPageClient from '../CommunityPageClient';
import { getCommunityMetadata } from '@/lib/communityMetadata';

export const metadata: Metadata = getCommunityMetadata({ section: 'workflows' });

export default function CommunityWorkflowsPage() {
  return (
    <Suspense fallback={null}>
      <CommunityPageClient section="workflows" />
    </Suspense>
  );
}
