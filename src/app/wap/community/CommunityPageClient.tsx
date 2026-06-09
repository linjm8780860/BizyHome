'use client';

import { lazy, Suspense } from 'react';
import HomeHead from '@/components/wap/homeHead';
import MainContent from './MainContent';
import type { CommunityContentSection } from '@/lib/communityRoutes';

const AiApp = lazy(() => import('./AiApp'));
const WorkflowsContent = lazy(() => import('./WorkflowsContent'));
const Mine = lazy(() => import('./Mine'));
const McpContent = lazy(() => import('./McpContent'));

interface CommunityPageClientProps {
  section?: CommunityContentSection;
}

const lazyFallback = <div className="flex justify-center items-center h-full">加载中...</div>;

function renderSection(section: CommunityContentSection) {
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
    case 'mcp':
      return (
        <Suspense fallback={lazyFallback}>
          <McpContent mode="publicity" />
        </Suspense>
      );
    case 'my':
      return (
        <Suspense fallback={lazyFallback}>
          <Mine />
        </Suspense>
      );
  }
}

export default function CommunityPageClient({ section = 'app' }: CommunityPageClientProps) {
  return (
    <>
      <HomeHead />
      <div className="flex w-full h-[calc(100vh-100px)] overflow-hidden">
        <div className="flex-1 h-full">{renderSection(section)}</div>
      </div>
    </>
  );
}
