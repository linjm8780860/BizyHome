import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommunityPageClient from '../CommunityPageClient';
import { getCommunityMetadata } from '@/lib/communityMetadata';

export const metadata: Metadata = getCommunityMetadata({ section: 'models' });

export default function CommunityModelsPage() {
  return (
    <Suspense fallback={null}>
      <CommunityPageClient section="models" />
    </Suspense>
  );
}
