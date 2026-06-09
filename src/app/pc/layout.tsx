'use client';
import HomeHead from '@/components/pc/models/homeHead';
import Sidebar from '@/components/pc/models/Sidebar';
import FloatingHelpButton from '@/components/pc/models/FloatingHelpButton';
import RealNameAuthGate from '@/components/pc/models/RealNameAuthGate';
// import type { Metadata } from 'next';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { TransitionErrorBoundary } from '@/components/error/TransitionErrorBoundary';
import {
  getCurrentCommunityMenuPath,
  isPcCommunityDetailWithoutSidebarActive,
} from '@/lib/communityRoutes';

// export const metadata: Metadata = {
//   title: 'BizyAir: 基于ComfyUI的即开即用的云端AI创作空间',
//   description: '稳定、高效、变现——云端ComfyUI全托管方案，开放AI应用市场，让创意轻松变现。',
//   keywords:
//     'Wan,AI Video,ComfyUI,Flux,Krea,Diffusers,StableDiffusion,SD,Comfy workflow,AI,AI App,ipadpter,controlnet,animatediff,liveportrait,image generation,Workflow,LoRA,SD Models,checkpoint,lora,webui,AI image',
// };
const whiteUrlsSidebar: string[] = [
  '/community',
  '/community/app',
  '/community/models',
  '/community/workflows',
  '/community/mcp',
  '/',
  '/workbench',
  '/user',
  '/pc/user',
  '/userspace/{id}',
  '/pc/userspace/{id}',
  '/community/models/publicity/{id}',
  '/community/models/detail/{id}',
  '/community/mcp/{id}',
  '/community/models/my/{id}',
  '/search',
  '/publish/model',
  '/claim-coupons',
  '/coupon-center',
  '/user/topup',
  '/user/orders',
  '/user/bills',
  '/user/api-key',
  '/user/instances',
  '/gift',
  '/publish/mcp',
  '/publish',
  '/dynamics',
  '/pc/dynamics',
  '/creation',
  '/pc/creation',
  '/invoice',
  '/pc/invoice',
  '/account/authentication',
  '/pc/modelzoo',
  '/playground',
];
const blackUrlHead: string[] = ['/comfy-ui', '/oauth'];
const STANDALONE_CREATION_DETAIL_REGEX = /^\/(?:pc\/)?creations\/[^/]+$/;
// 判端是否在名单内
function isInList(url: string, type: string): boolean {
  if (!url) return false;
  const whiteUrls = type === 'sidebar' ? whiteUrlsSidebar : blackUrlHead;
  const cleanUrl = url.split('?')[0].replace(/\/$/, '') || '/';

  return whiteUrls.some(whiteUrl => {
    const cleanWhite = whiteUrl.replace(/\/$/, '') || '/';
    if (cleanWhite.includes('{id}')) {
      const pattern = cleanWhite.replace('{id}', '([^/]+)$');
      return new RegExp(pattern).test(cleanUrl);
    }
    return cleanUrl === cleanWhite;
  });
}
export default function PCLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const searchParams = useSearchParams();
  const pathName = usePathname();
  const currentPath = getCurrentCommunityMenuPath(pathName, searchParams?.get('path')) || 'app';
  const disableCommunityActive = isPcCommunityDetailWithoutSidebarActive(pathName);
  const isStandaloneCreationDetailRoute = STANDALONE_CREATION_DETAIL_REGEX.test(pathName || '');
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = 'auto';
      document.body.style.overflow = 'auto';
    };
  }, [pathName]);
  return (
    <TransitionErrorBoundary>
      <div className="pc-layout w-screen h-screen flex flex-col overflow-hidden bg-slate-950/90 text-white">
        {!isInList(pathName, 'head') && !isStandaloneCreationDetailRoute && <HomeHead />}
        <div className="flex w-full flex-1 min-h-0 overflow-hidden bg-slate-950/90">
          {!isStandaloneCreationDetailRoute && isInList(pathName, 'sidebar') && (
            <div className="bg-slate-950/90 h-full flex-shrink-0 border-r border-white/5">
              <Sidebar currentPath={currentPath} disableCommunityActive={disableCommunityActive} />
            </div>
          )}
          <div
            className={`h-full min-w-0 flex-1 bg-slate-950/90 scrollbar-custom ${isInList(pathName, 'head') ? 'overflow-hidden' : 'overflow-y-auto'}`}
          >
            {children}
          </div>
        </div>
        {!isInList(pathName, 'head') && !isStandaloneCreationDetailRoute && <FloatingHelpButton />}
        <RealNameAuthGate />
      </div>
    </TransitionErrorBoundary>
  );
}
