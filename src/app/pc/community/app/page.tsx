import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommunityPageClient from '../CommunityPageClient';
import { getCommunityMetadata } from '@/lib/communityMetadata';

export const metadata: Metadata = getCommunityMetadata({ section: 'app' });

export default function CommunityAppPage() {
  return (
    <Suspense fallback={null}>
      <CommunityPageClient section="app" />
    </Suspense>
  );
}
