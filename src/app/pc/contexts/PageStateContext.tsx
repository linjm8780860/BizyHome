import { useEffect, ReactNode } from 'react';

// 定义PageType类型
export type PageType = 'community' | 'my' | 'recommended' | 'workflows' | 'quickStart' | 'mine';

// 定义PageStates接口
export interface PageStates {
  community: Record<string, any>;
  my: Record<string, any>;
  recommended: Record<string, any>;
  workflows: Record<string, any>;
  quickStart: Record<string, any>;
  [key: string]: Record<string, any>;
}

// 检查是否在浏览器环境
const isBrowser = typeof window !== 'undefined';

// 这个组件目前未被使用，但定义了可用于未来的功能
// 当应用需要保存页面状态时可以启用此Provider
export function PageStateProvider({ children }: { children: ReactNode }) {
  // 初始化时从localStorage加载状态
  useEffect(() => {
    if (isBrowser) {
      try {
        const savedStates = localStorage.getItem('pageStates');
        if (savedStates) {
          console.log('加载页面状态:', savedStates);
        }
      } catch (error) {
        console.error('加载页面状态失败:', error);
      }
    }
  }, []);

  // 返回包含children的JSX
  return <>{children}</>;
}
