'use client';

import { useEffect } from 'react';

export default function BaiduAnalytics() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://hm.baidu.com/hm.js?5ab55aeb74e084e57b24a285066cd94f';
    script.async = true;

    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      // 清理 window._hmt 引用，避免热更新重复累积
      if (typeof window !== 'undefined' && (window as any)._hmt) {
        try {
          delete (window as any)._hmt;
        } catch (e: any) {
          console.error(e);
          (window as any)._hmt = [];
        }
      }
    };
  }, []);

  return null;
}

declare global {
  interface Window {
    _hmt?: any[];
  }
}
