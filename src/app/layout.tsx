import type { Metadata } from 'next';
// import { Geist, Geist_Mono } from "next/font/google";
import './globals.css';
import '../assets/css/pc/alick.css';

// import ClarityInit from '@/components/pc/models/ClarityInit';
import { PCToaster } from '@/components/pc/models/pc-toaster';
import BaiduAnalytics from '@/components/pc/models/BaiduAnalytics';
import AliyunCaptchaInit from '@/components/pc/models/AliyunCaptchaInit';
import AliyunRumInit from '@/components/pc/models/AliyunRumInit';
import { TourProvider } from '@/components/tour';

import { apiClient } from '@/lib/apiClient';
import { cookies } from 'next/headers';
import { NavigationCleanup } from '@/components/NavigationCleanup';
import { Suspense } from 'react';
import ServiceWorkerRegister from '@/components/common/ServiceWorkerRegister';

const shouldPreventSearchIndexing = process.env.NEXT_PUBLIC_ENV !== 'production';

export const metadata: Metadata = {
  title: 'BizyAir: 基于ComfyUI的即开即用的云端AI创作空间',
  description: '稳定、高效、变现——云端ComfyUI全托管方案，开放AI应用市场，让创意轻松变现。',
  keywords:
    'Wan,AI Video,ComfyUI,Flux,Krea,Diffusers,StableDiffusion,SD,Comfy workflow,AI,AI App,ipadpter,controlnet,animatediff,liveportrait,image generation,Workflow,LoRA,SD Models,checkpoint,lora,webui,AI image',
  robots: shouldPreventSearchIndexing
    ? {
        index: false,
        follow: false,
        nocache: true,
      }
    : undefined,
  verification: {
    google: 'S9e9oBFLSlqyWHR9Y7Op9OWzkNG4pXz0DVwXQ7EWoOI',
  },
  themeColor: '#7c3aed',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'BizyHome',
  },
  formatDetection: {
    telephone: false,
  },
  manifest: '/api/special/manifest',
  other: {
    google: 'notranslate',
    'baidu-site-verification': 'codeva-3FzUrZKEsB',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  if (cookieStore.get('auth_token')?.value) {
    apiClient.setApiKey(`Bearer ${cookieStore.get('auth_token')?.value}`);
  }

  return (
    <html id="bizyhome-root" lang="en" translate="no">
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-512.png" />
      </head>
      <body className="dark bg-black overflow-x-hidden antialiased">
        <TourProvider>
          <ServiceWorkerRegister />
          <AliyunCaptchaInit />
          <Suspense fallback={null}>
            <NavigationCleanup />
          </Suspense>
          {children}
          {/* 阿里云ARMS  */}
          <AliyunRumInit />
          <PCToaster />
          <BaiduAnalytics />
        </TourProvider>
      </body>
    </html>
  );
}
