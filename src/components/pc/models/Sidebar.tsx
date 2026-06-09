'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import { isLoginPermit } from '@/utils/utils';
import { useRealNameGate } from '@/hooks/useRealNameGate';
import mcpIcon from '@/assets/images/MCP.svg';
import { type LucideIcon } from 'lucide-react';
import sidebarCutOff from '@/assets/images/sidebar-cut-off.svg';
import betaIcon from '@/assets/images/playground/Beta.svg';
import logo from '@/assets/images/logo.png';
import smlLogo from '@/assets/images/sml-logo.png';
import { useState, useEffect } from 'react';
import indentLeft from '@/assets/images/indentLeft.svg';
// import doubleLeft from '@/assets/images/menu.svg';
import { clearWorkbenchNavState } from '@/utils/workbenchNav';

import sidebar1Icon from '@/assets/images/sidebar-1.svg';
import sidebar2Icon from '@/assets/images/sidebar-2.svg';
// import sidebar3Icon from '@/assets/images/sidebar-3.svg';
import sidebar4Icon from '@/assets/images/sidebar-4.svg';
import sidebar5Icon from '@/assets/images/sidebar-5.svg';
import sidebar6Icon from '@/assets/images/sidebar-6.svg';
import sidebar7Icon from '@/assets/images/sidebar-7.svg';
import sidebar8Icon from '@/assets/images/sidebar-8.svg';
import sidebar9Icon from '@/assets/images/sidebar-9.svg';
import sidebar11Icon from '@/assets/images/sidebar-11.svg';
// import sidebar10Icon from '@/assets/images/sidebar-10.svg';
import docIcon from '@/assets/images/file-text.svg';
import arrowIcon from '@/assets/images/document_arrow.svg';
import worksSquareIcon from '@/assets/images/work_square/sidebarIcon.svg';
import creationIcon from '@/assets/images/playground/creation-icon.svg';
import { COMMUNITY_MENU_PATH_ROUTES, getCurrentCommunityMenuPath } from '@/lib/communityRoutes';

interface SidebarProps {
  currentPath: string;
  showLogo?: boolean;
  disableCommunityActive?: boolean;
}

type SidebarMenuItem = {
  router: string;
  path: string;
  label: string;
  className: string;
  icon?: any;
  lucideIcon?: LucideIcon;
  openInNewTab?: boolean;
  showBeta?: boolean;
};

export default function Sidebar({
  showLogo = false,
  disableCommunityActive = false,
}: SidebarProps) {
  const [isShowAll, setIsShowAll] = useState(false);
  const [iconsLoaded, setIconsLoaded] = useState(false);
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { metadata: currentUser, isUnauthed } = useRealNameGate();
  // 获取当前URL中的社区路径，兼容旧 query 路由和新 path 路由
  const currentCommunityPath = getCurrentCommunityMenuPath(pathname, searchParams?.get('path'));

  // 预加载所有图标
  useEffect(() => {
    const iconUrls = [
      sidebar1Icon.src,
      sidebar4Icon.src,
      sidebar5Icon.src,
      sidebar6Icon.src,
      sidebar8Icon.src,
      sidebar9Icon.src,
      mcpIcon.src,
      indentLeft.src,
      worksSquareIcon.src,
      creationIcon.src,
      betaIcon.src,
    ];

    let loadedCount = 0;
    const totalIcons = iconUrls.length;

    const checkAllLoaded = () => {
      loadedCount++;
      if (loadedCount === totalIcons) {
        setIconsLoaded(true);
      }
    };

    iconUrls.forEach(url => {
      const img = new window.Image();
      img.onload = checkAllLoaded;
      img.onerror = checkAllLoaded; // 即使加载失败也继续
      img.src = url;
    });
  }, []);
  // 判断菜单项是否激活
  const isActive = (itemRouter: string, itemPath: string) => {
    if (itemRouter === 'pc/user') {
      if (pathname === '/pc/user') {
        return true;
      }
      // 如果是具体的个人空间页面 /user/[userId]，则只有是自己的空间才高亮
      const userMatch = pathname?.match(/^\/(?:pc\/)?userspace\/([^\/]+)$/);
      if (userMatch) {
        const urlUserId = userMatch[1];
        return !!currentUser?.id && urlUserId === currentUser.id;
      }
      return false;
    }
    if (itemRouter === 'community') {
      if (disableCommunityActive) {
        return false;
      }
      return currentCommunityPath === itemPath;
    }

    return pathname === `/${itemRouter}` && (searchParams?.get('path') || '') === itemPath;
  };

  const isItemDisabled = (itemRouter: string) => {
    if (!isUnauthed) {
      return false;
    }
    // 允许访问首页和实名认证页
    return itemRouter !== '' && itemRouter !== 'account/authentication';
  };

  const menuItems: SidebarMenuItem[] = [
    { router: '', path: '', label: '首页', icon: sidebar1Icon, className: 'sidebar1' },
    {
      router: 'creation',
      path: 'creation',
      label: '作品广场',
      icon: worksSquareIcon,
      className: 'worksSquareIcon',
    },
    // {
    //   router: 'playground',
    //   path: '',
    //   label: '快捷创作',
    //   icon: creationIcon,
    //   className: 'creationIcon',
    //   showBeta: true,
    // },
    {
      router: 'pc/modelzoo',
      path: '',
      label: '模型服务',
      icon: sidebar7Icon,
      className: 'sidebar7',
      openInNewTab: true,
    },
    {
      router: 'community',
      path: 'app',
      label: 'AI应用',
      icon: sidebar6Icon,
      className: 'sidebar6',
    },
    // { router: 'community', path: 'images', label: '作品广场', icon: sidebar3Icon },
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
  const menuItems2: SidebarMenuItem[] = [
    { router: 'workbench', path: '', label: '工作台', icon: sidebar9Icon, className: 'sidebar9' },
    {
      router: 'pc/user',
      path: '',
      label: '个人中心',
      icon: sidebar8Icon,
      className: 'sidebar8',
    },
    {
      router: 'publish/model',
      path: 'model',
      label: '发布模型',
      icon: sidebar2Icon,
      className: 'sidebar11',
    },
    // { router: 'teamspace', path: '', label: '团队空间', icon: sidebar10Icon },
  ];

  const createQueryString = (path: string) => {
    if (path === '') {
      return '';
    }
    const params = new URLSearchParams();
    params.set('path', path);
    const query = params.toString();
    return query ? `?${query}` : '';
  };

  // 生成菜单目标地址，保留原有路由规则
  const getMenuItemHref = (route: string, path: string) => {
    if (route === 'community') {
      return COMMUNITY_MENU_PATH_ROUTES[path] || `/${route}${createQueryString(path)}`;
    }
    // 点击个人中心且已登录时，直接跳转到自己的空间，避免中间重定向导致的闪烁
    if (route === 'pc/playground') {
      return '/pc/playground?media_type=image';
    }
    if (route === 'pc/user') {
      return currentUser?.id ? `/userspace/${currentUser.id}` : '/user';
    }
    return `/${route}${createQueryString(path)}`;
  };

  const handleMenuItemClick = (
    e: React.MouseEvent<HTMLAnchorElement, MouseEvent>,
    route: string
  ) => {
    // 检查是否需要登录权限（工作台）
    const needsLogin = route === 'workbench' || route === 'publish/model' || route === 'invoice';

    if (route === 'workbench') {
      clearWorkbenchNavState();
    }

    if (isItemDisabled(route)) {
      e.preventDefault();
      // 这里可以按需展示提示
      return;
    }

    if (!needsLogin) {
      return;
    }

    const allowVisit = isLoginPermit(() => {
      // 使用 href 导航：水合前也可点击跳转
    });
    if (allowVisit === false) {
      e.preventDefault();
    }
  };

  return (
    <div
      className={`h-full text-white p-4 box-border relative transition-all ${isShowAll ? 'w-[84px]' : 'w-48'}`}
    >
      {showLogo && (
        <div className="pb-[30px] pl-2 mt-[-4px]">
          <Link href="/" className="cursor-pointer block">
            {!isShowAll ? (
              <Image
                className="w-[142px] h-[42px]"
                src={logo}
                alt="BizyAir"
                width={142}
                height={42}
              />
            ) : (
              <div className="w-[36px] h-[36px] pt-4 pl-2 box-content">
                <Image
                  className="w-[36px] h-[36px]"
                  src={smlLogo}
                  alt="BizyAir"
                  width={36}
                  height={36}
                />
              </div>
            )}
          </Link>
        </div>
      )}

      {menuItems.map(item => {
        const disabled = isItemDisabled(item.router);
        return (
          <Link
            key={item.router + item.path}
            href={disabled ? '#' : getMenuItemHref(item.router, item.path)}
            {...('openInNewTab' in item && item.openInNewTab && !disabled
              ? { target: '_blank' as const, rel: 'noopener noreferrer' as const }
              : {})}
            onClick={e => handleMenuItemClick(e, item.router)}
            className={`block mb-2 overflow-hidden px-4 py-2 rounded-full transition-all group ${
              isActive(item.router, item.path) ? 'bg-[#6E29F680]/50 ' : ''
            }${!isShowAll ? 'w-40' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span className="flex items-center gap-2 relative h-5">
              {item.lucideIcon ? (
                <item.lucideIcon
                  className={`absolute left-0 w-5 h-5 transition-opacity ${
                    iconsLoaded
                      ? `text-slate-400 hover:text-white ${isActive(item.router, item.path) ? 'text-white' : 'text-slate-400'}`
                      : 'opacity-0'
                  }`}
                />
              ) : (
                <span
                  className={`${item.className} absolute left-0 w-5 h-5 transition-opacity ${
                    iconsLoaded
                      ? `bg-slate-400 hover:bg-white ${isActive(item.router, item.path) ? 'bg-white' : 'bg-slate-400'}`
                      : 'opacity-0'
                  }`}
                ></span>
              )}
              {!isShowAll ? (
                <span className="absolute left-10 flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                  <span className="text-sm">{item.label}</span>
                  {'showBeta' in item && item.showBeta ? (
                    <Image
                      src={betaIcon}
                      alt="Beta"
                      width={25}
                      height={11}
                      className="shrink-0 translate-x-[1px]"
                    />
                  ) : null}
                </span>
              ) : null}
            </span>
          </Link>
        );
      })}
      <div className="w-full h-1 py-4 mb-2">
        <Image
          className={`w-full h-1 transition-all ${isShowAll ? 'opacity-0' : 'opacity-100'}`}
          src={sidebarCutOff}
          alt={'sidebarCutOff'}
          width={250}
          height={6}
        />
      </div>
      {menuItems2.map(item => {
        const disabled = isItemDisabled(item.router);
        return (
          <Link
            key={item.router + item.path}
            href={disabled ? '#' : getMenuItemHref(item.router, item.path)}
            onClick={e => handleMenuItemClick(e, item.router)}
            className={`block mb-2 overflow-hidden px-4 py-2 rounded-full transition-all group ${
              isActive(item.router, item.path) ? 'bg-[#6E29F680]/50 ' : ''
            }${!isShowAll ? 'w-40' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span className="flex items-center gap-2 relative h-5">
              {item.lucideIcon ? (
                <item.lucideIcon
                  className={`absolute left-0 w-5 h-5 transition-opacity ${
                    iconsLoaded
                      ? `text-slate-400 hover:text-white ${isActive(item.router, item.path) ? 'text-white' : 'text-slate-400'}`
                      : 'opacity-0'
                  }`}
                />
              ) : (
                <span
                  className={`${item.className} absolute left-0 w-5 h-5 transition-opacity ${
                    iconsLoaded
                      ? `bg-slate-400 hover:bg-white ${isActive(item.router, item.path) ? 'bg-white' : 'bg-slate-400'}`
                      : 'opacity-0'
                  }`}
                ></span>
              )}
              {!isShowAll ? <span className="absolute left-10 text-sm">{item.label}</span> : null}
            </span>
          </Link>
        );
      })}
      <div className="w-full h-1 py-4 mb-2">
        <Image
          className={`w-full h-1 transition-all ${isShowAll ? 'opacity-0' : 'opacity-100'}`}
          src={sidebarCutOff}
          alt={'sidebarCutOff'}
          width={250}
          height={6}
        />
      </div>
      {/* {menuItems3.map(item => {
        const disabled = isItemDisabled(item.router);
        return (
          <Link
            key={item.router + item.path}
            href={disabled ? '#' : getMenuItemHref(item.router, item.path)}
            onClick={e => handleMenuItemClick(e, item.router)}
            className={`block mb-2 overflow-hidden px-4 py-2 rounded-full transition-all group ${
              isActive(item.router, item.path) ? 'bg-[#6E29F680]/50 ' : ''
            }${!isShowAll ? 'w-40' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span className="flex items-center gap-2 relative h-5">
              {item.lucideIcon ? (
                <item.lucideIcon
                  className={`absolute left-0 w-5 h-5 transition-opacity ${
                    iconsLoaded
                      ? `text-slate-400 hover:text-white ${isActive(item.router, item.path) ? 'text-white' : 'text-slate-400'}`
                      : 'opacity-0'
                  }`}
                />
              ) : (
                <span
                  className={`${item.className} absolute left-0 w-5 h-5 transition-opacity ${
                    iconsLoaded
                      ? `bg-slate-400 hover:bg-white ${isActive(item.router, item.path) ? 'bg-white' : 'bg-slate-400'}`
                      : 'opacity-0'
                  }`}
                ></span>
              )}
              {!isShowAll ? <span className="absolute left-10 text-sm">{item.label}</span> : null}
            </span>
          </Link>
        );
      })} */}
      <div
        className={`${!isShowAll && '-scale-x-100'} z-[100] indentLeft fixed top-[15px] left-4 w-6 h-6 cursor-pointer transition-all ${
          iconsLoaded ? 'bg-white/50 hover:bg-white' : 'opacity-0'
        }`}
        onClick={() => setIsShowAll(!isShowAll)}
      ></div>
      <div
        className={`fixed bottom-10 left-4 gap-2 transition-all ${
          !isShowAll ? 'flex w-40' : 'hidden'
        }`}
      >
        <a
          href="https://docs.bizyair.cn/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 border border-[#FFFFFF1A]  hover:bg-[#1e293b] rounded-xl py-2 flex flex-col items-center justify-center cursor-pointer transition-all group"
        >
          <span className="text-[12px] text-[#94A3B8] group-hover:text-white transition-colors leading-tight text-center">
            文档
          </span>
          <span className="text-[12px] text-[#94A3B8] group-hover:text-white transition-colors leading-tight text-center">
            中心
          </span>
        </a>
        <a
          href="https://siliconflow.feishu.cn/wiki/RsoiwFqhUib1iEktf0BcjQMFnef?from=from_copylink"
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 border border-[#FFFFFF1A]  hover:bg-[#1e293b] rounded-xl py-2 flex flex-col items-center justify-center cursor-pointer transition-all group"
        >
          <span className="text-[12px] text-[#94A3B8] group-hover:text-white transition-colors leading-tight text-center">
            用户
          </span>
          <span className="text-[12px] text-[#94A3B8] group-hover:text-white transition-colors leading-tight text-center">
            工具书
          </span>
        </a>
      </div>
      <style jsx>{`
        .sidebar1 {
          mask: url(${sidebar1Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar2 {
          mask: url(${sidebar2Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar4 {
          mask: url(${sidebar4Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar5 {
          mask: url(${sidebar5Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar6 {
          mask: url(${sidebar6Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar7 {
          mask: url(${sidebar7Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar8 {
          mask: url(${sidebar8Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar9 {
          mask: url(${sidebar9Icon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .sidebar11 {
          mask: url(${sidebar11Icon.src}) no-repeat center center;
          mask-size: 90% 90%; /* 90% 90% 先临时解决图片大小不一致问题 */
        }

        .doc {
          mask: url(${docIcon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .arrow {
          mask: url(${arrowIcon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .indentLeft {
          mask: url(${indentLeft.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .mcpIcon {
          mask: url(${mcpIcon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .worksSquareIcon {
          mask: url(${worksSquareIcon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
        .creationIcon {
          mask: url(${creationIcon.src}) no-repeat center center;
          mask-size: 100% 100%;
        }
      `}</style>
    </div>
  );
}
