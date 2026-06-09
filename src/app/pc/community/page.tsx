import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import CommunityPageClient from './CommunityPageClient';
import { getCommunityMetadata } from '@/lib/communityMetadata';
import {
  getLegacyCommunityRedirectPath,
  normalizeCommunityContentSection,
} from '@/lib/communityRoutes';

interface PageProps {
  searchParams: Promise<{
    path?: string;
    isOfficial?: string;
  }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  return getCommunityMetadata(await searchParams);
}

export default async function CommunityPage({ searchParams }: PageProps) {
  const { path, isOfficial } = await searchParams;
  const redirectPath = getLegacyCommunityRedirectPath(path, isOfficial);

  if (redirectPath) {
    permanentRedirect(redirectPath);
  }

  return (
    <Suspense fallback={null}>
      <CommunityPageClient section={normalizeCommunityContentSection(path)} />
    </Suspense>
  );
}
