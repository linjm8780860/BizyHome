'use client';

import React from 'react';
import { createRoot } from 'react-dom/client';
import Shadet from './Shadet';

interface ShadetOptions {
  content?: string;
  z?: string;
  className?: string;
}

import { GlobalModalRegistry } from '@/lib/globalModal';

export function useShadet(options: ShadetOptions) {
  // 这个函数需要在客户端环境中执行
  if (typeof document === 'undefined') {
    return { close: () => {} };
  }

  const container = document.createElement('div');
  container.className = 'shadcn-root';
  document.body.appendChild(container);

  const root = createRoot(container);
  root.render(React.createElement(Shadet, options));

  function close() {
    unregister();
    root.unmount();
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }

  // 注册到全局清理中心
  const unregister = GlobalModalRegistry.register(close);

  return {
    close,
  };
}
