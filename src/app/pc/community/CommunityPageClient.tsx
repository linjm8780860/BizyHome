'use client';

import { lazy, Suspense } from 'react';
import MainContent from './MainContent';
import type { CommunityContentSection } from '@/lib/communityRoutes';

const WorkflowsContent = lazy(() => import('./Workflows'));
const Mine = lazy(() => import('./Mine'));
const AiApp = lazy(() => import('./AiApp'));
const McpContent = lazy(() => import('./McpContent'));

interface CommunityPageClientProps {
  section?: CommunityContentSection;
}

const lazyFallback = (
  <div className="flex justify-center items-center h-full overflow-hidden">加载中...</div>
);

export default function CommunityPageClient({ section = 'app' }: CommunityPageClientProps) {
  switch (section) {
    case 'app':
      return (
        <Suspense fallback={lazyFallback}>
          <AiApp />
        </Suspense>
      );
    case 'publicity':
    case 'workflows':
      return (
        <Suspense fallback={lazyFallback}>
          <WorkflowsContent />
        </Suspense>
      );
    case 'models':
      return <MainContent />;
    case 'my':
      return (
        <Suspense fallback={lazyFallback}>
          <Mine />
        </Suspense>
      );
    case 'mcp':
      return (
        <Suspense fallback={lazyFallback}>
          <McpContent mode="publicity" />
        </Suspense>
      );
  }
}
