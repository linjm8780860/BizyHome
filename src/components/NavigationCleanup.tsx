'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { GlobalModalRegistry } from '@/lib/globalModal';

/**
 * 导航监听组件
 * 监听到路径或搜索参数变化时，自动清理全局弹窗
 */
export function NavigationCleanup() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // 路径或查询参数变化时，执行清理
    GlobalModalRegistry.cleanupAll();
  }, [pathname, searchParams]);

  return null;
}
