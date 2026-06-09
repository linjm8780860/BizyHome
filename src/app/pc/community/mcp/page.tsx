import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommunityPageClient from '../CommunityPageClient';
import { getCommunityMetadata } from '@/lib/communityMetadata';

export const metadata: Metadata = getCommunityMetadata({ section: 'mcp' });

export default function CommunityMcpPage() {
  return (
    <Suspense fallback={null}>
      <CommunityPageClient section="mcp" />
    </Suspense>
  );
}
