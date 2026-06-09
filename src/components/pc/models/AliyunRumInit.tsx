'use client';

import { useEffect } from 'react';
import { useUserStore } from '@/store/userStore';

export default function AliyunRumInit() {
  const metadata = useUserStore(state => state.metadata);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initRum = async () => {
      try {
        const armsRum = await import('@arms/rum-browser');
        armsRum.default.init({
          endpoint:
            'https://proj-xtrace-1beaf65c189520c6ab1e9b64b7692ddc-cn-hangzhou.cn-hangzhou.log.aliyuncs.com/rum/web/v2?workspace=default-cms-1999608329260614-cn-hangzhou&service_id=josvduvuiu@53b5a26a08da8a2477115',
          env: 'prod',
          spaMode: 'history',
          user: {
            id: metadata?.id || '',
            name: metadata?.name || '',
            tags: JSON.stringify({
              user_id: metadata?.id || '',
              role: metadata?.level?.toString() || '',
            }),
          },
          collectors: {
            perf: true,
            webVitals: true,
            api: true,
            staticResource: true,
            jsError: true,
            consoleError: false,
            action: true,
          },
          filters: {
            exception: [
              /chrome-extension:\/\//,
              /moz-extension:\/\//,
              /safari-web-extension:\/\//,
              /safari-extension:\/\//,
              /^ResizeObserver loop/,
            ],
          },
          tracing: true,
        });
      } catch (error) {
        console.error('Aliyun RUM init failed:', error);
      }
    };

    initRum();
  }, [metadata?.id]);

  return null;
}
