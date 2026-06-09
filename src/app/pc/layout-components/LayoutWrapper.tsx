'use client';

import { usePathname } from 'next/navigation';
import Sidebar from '@/components/pc/models/Sidebar';
import HomeHead from '@/components/pc/models/homeHead';

// 白名单路由：这些路由只返回 children，不包含 Sidebar 和 HomeHead
const WHITELIST_ROUTES: (string | RegExp)[] = [
  '/comfy-ui',
  /^\/community\/app\/[^/]+$/, // 匹配 /community/app/{id} 动态路由
];

/**
 * 检查路径是否匹配白名单路由
 * @param pathname 当前路径
 * @param routes 白名单路由数组，可以是字符串（包含匹配）或正则表达式（精确匹配）
 * @returns 是否匹配
 */
function isWhitelistRoute(pathname: string | null, routes: (string | RegExp)[]): boolean {
  if (!pathname) return false;

  return routes.some(route => {
    if (typeof route === 'string') {
      // 字符串：使用包含匹配
      return pathname.includes(route);
    } else if (route instanceof RegExp) {
      // 正则表达式：使用精确匹配
      return route.test(pathname);
    }
    return false;
  });
}

export default function LayoutWrapper({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const shouldRenderOnlyChildren = isWhitelistRoute(pathname, WHITELIST_ROUTES);

  if (shouldRenderOnlyChildren) {
    return <>{children}</>;
  }

  return (
    <div className="flex justify-between w-screen h-screen">
      <Sidebar currentPath="home" />
      <div className="flex-1 flex flex-col min-w-[960px] h-screen">
        <HomeHead />
        <div className="px-8 flex-1 overflow-y-auto scrollbar-custom">{children}</div>
      </div>
    </div>
  );
}
