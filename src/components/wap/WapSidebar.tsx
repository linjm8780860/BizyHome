'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import mcpIcon from '@/assets/images/MCP.svg';
import sidebarCutOff from '@/assets/images/sidebar-cut-off.svg';
import { useEffect } from 'react';

import sidebar1Icon from '@/assets/images/sidebar-1.svg';
import sidebar4Icon from '@/assets/images/sidebar-4.svg';
import sidebar5Icon from '@/assets/images/sidebar-5.svg';
import sidebar6Icon from '@/assets/images/sidebar-6.svg';
import sidebar8Icon from '@/assets/images/sidebar-8.svg';
import worksSquareIcon from '@/assets/images/work_square/sidebarIcon.svg';
import { COMMUNITY_MENU_PATH_ROUTES, getCurrentCommunityMenuPath } from '@/lib/communityRoutes';

interface WapSidebarProps {
  onClose: () => void;
}

type SidebarMenuItem = {
  router: string;
  path: string;
  label: string;
  className: string;
  icon?: any;
};

export default function WapSidebar({ onClose }: WapSidebarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // 预加载图标以避免跳动
  useEffect(() => {
    const iconUrls = [
      sidebar1Icon.src,
      sidebar4Icon.src,
      sidebar5Icon.src,
      sidebar6Icon.src,
      sidebar8Icon.src,
      mcpIcon.src,
      worksSquareIcon.src,
    ];

    iconUrls.forEach(url => {
      const img = new window.Image();
      img.src = url;
    });
  }, []);

  // 菜单列表一：核心资产库
  const menuItems: SidebarMenuItem[] = [
    { router: '', path: '', label: '首页', icon: sidebar1Icon, className: 'sidebar1' },
    {
      router: 'creation',
      path: '',
      label: '作品广场',
      icon: worksSquareIcon,
      className: 'worksSquareIcon',
    },
    {
      router: 'community',
      path: 'app',
      label: 'AI应用',
      icon: sidebar6Icon,
      className: 'sidebar6',
    },
    {
      router: 'community',
      path: 'models',
      label: '模型库',
      icon: sidebar4Icon,
      className: 'sidebar4',
    },
    {
      router: 'community',
      path: 'publicity',
      label: '工作流',
      icon: sidebar5Icon,
      className: 'sidebar5',
    },
    {
      router: 'community',
      path: 'mcp',
      label: 'MCP',
      icon: mcpIcon,
      className: 'mcpIcon',
    },
  ];

  // 菜单列表二：用户中心
  const menuItems2: SidebarMenuItem[] = [
    {
      router: 'community',
      path: 'my',
      label: '个人中心',
      icon: sidebar8Icon,
      className: 'sidebar8',
    },
  ];

  // 创建查询参数字符 - 单 return 保证
  const createQueryString = (path: string) => {
    const params = new URLSearchParams();
    if (path !== '') {
      params.set('path', path);
    }
    const query = params.toString();
    const result = query ? `?${query}` : '';
    return result;
  };

  // 生成路由跳转链接 - 单 return 保证
  const getMenuItemHref = (route: string, path: string) => {
    let targetPath = route === '' ? '/' : `/${route}${createQueryString(path)}`;
    if (route === 'community') {
      targetPath = COMMUNITY_MENU_PATH_ROUTES[path] || targetPath;
    }
    return targetPath;
  };

  // 判断高亮激活状态 - 单 return 保证
  const isActive = (itemRouter: string, itemPath: string) => {
    const cleanPathname = pathname.replace(/^\/(wap|pc)/, '') || '/';

    // 首页的特殊判断
    if (itemRouter === '' && itemPath === '') {
      const isHome = cleanPathname === '/' || cleanPathname === '/home';
      return isHome;
    }

    // 社区页面的特殊匹配
    if (itemRouter === 'community') {
      const currentPath = getCurrentCommunityMenuPath(cleanPathname, searchParams?.get('path'));
      const isMatched = currentPath === itemPath;
      return isMatched;
    }

    const isMatchedRoute = cleanPathname === `/${itemRouter}`;
    return isMatchedRoute;
  };

  // 渲染菜单项的方法 - 单 return 保证
  const renderMenuItem = (item: SidebarMenuItem) => {
    const isActived = isActive(item.router, item.path);
    const itemHref = getMenuItemHref(item.router, item.path);

    return (
      <Link
        key={item.router + item.path}
        href={itemHref}
        onClick={onClose}
        className={`block mb-2 cursor-pointer overflow-hidden px-5 py-2.5 rounded-full transition-all group ${
          isActived ? 'bg-[#6E29F680]/40 text-white font-medium' : 'text-slate-300'
        }`}
      >
        <span className="flex items-center gap-3 relative h-5">
          <img
            src={item.icon.src}
            alt=""
            className={`absolute left-0 w-5 h-5 object-contain transition-all duration-300 ${
              isActived ? 'opacity-100 brightness-125' : 'opacity-60 group-hover:opacity-100'
            }`}
          />
          <span className="absolute left-9">{item.label}</span>
        </span>
      </Link>
    );
  };

  // 整个主体抽屉渲染 - 单 return 保证
  const renderDrawerContent = () => {
    return (
      <div
        className="w-56 h-full bg-[#090d16] border-r border-[#1e293b] text-white p-5 box-border flex flex-col justify-between relative shadow-2xl overflow-y-auto custom-sidebar"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <div>
          {/* 核心服务 */}
          <div className="flex flex-col">{menuItems.map(item => renderMenuItem(item))}</div>

          <div className="w-full py-3 my-1">
            <Image
              className="w-full h-1 opacity-60"
              src={sidebarCutOff}
              alt="sidebarCutOff"
              width={200}
              height={4}
            />
          </div>

          {/* 个人中心 */}
          <div className="flex flex-col">{menuItems2.map(item => renderMenuItem(item))}</div>
        </div>

        {/* 底部指南 */}
        <div className="flex flex-col gap-2 border-t border-[#1e293b] pt-4">
          <a
            href="https://docs.bizyair.cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="border border-[#ffffff10] bg-slate-950/40 hover:bg-[#1e293b] rounded-lg py-2.5 text-center cursor-pointer transition-colors block text-xs text-slate-400 hover:text-white"
            onClick={onClose}
          >
            文档中心
          </a>
          <a
            href="https://siliconflow.feishu.cn/wiki/RsoiwFqhUib1iEktf0BcjQMFnef?from=from_copylink"
            target="_blank"
            rel="noopener noreferrer"
            className="border border-[#ffffff10] bg-slate-950/40 hover:bg-[#1e293b] rounded-lg py-2.5 text-center cursor-pointer transition-colors block text-xs text-slate-400 hover:text-white"
            onClick={onClose}
          >
            用户工具书
          </a>
        </div>

        <style jsx>{`
          .custom-sidebar::-webkit-scrollbar {
            display: none;
          }
        `}</style>
      </div>
    );
  };

  return renderDrawerContent();
}
