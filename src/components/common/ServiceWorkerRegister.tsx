'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
    ) {
      // 在页面加载完成后注册 Service Worker，避免阻塞页面的初次渲染
      const registerSW = () => {
        navigator.serviceWorker.register('/sw.js').then(
          registration => {
            console.log('Service Worker registration successful with scope: ', registration.scope);
          },
          err => {
            console.error('Service Worker registration failed: ', err);
          }
        );
      };

      if (document.readyState === 'complete') {
        registerSW();
      } else {
        window.addEventListener('load', registerSW);
        return () => window.removeEventListener('load', registerSW);
      }
    }
  }, []);

  return null;
}
