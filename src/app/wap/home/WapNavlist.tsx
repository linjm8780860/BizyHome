'use client';

import homeNavLisBg1 from '@/assets/images/home-nav-lis-bg1.png';
import homeNavLisBg2 from '@/assets/images/home-nav-lis-bg2.png';
import homeNavLisBg3 from '@/assets/images/home-nav-lis-bg3.png';
import homeNavLisBg4 from '@/assets/images/home-nav-lis-bg4.png';
import { useRouter } from 'next/navigation';

export default function WapNavlist() {
  const router = useRouter();

  const navItems = [
    {
      bg: homeNavLisBg1.src,
      title: 'AI应用',
      intro: '基于ComfyUI工作流打造，即开即用',
      router: '/community/app',
    },
    {
      bg: homeNavLisBg2.src,
      title: '模型',
      intro: '最新模型，供你选择',
      router: '/community/models',
    },
    {
      bg: homeNavLisBg3.src,
      title: '工作流',
      intro: '来自全球专业创作者的分享',
      router: '/community/workflows',
    },
    {
      bg: homeNavLisBg4.src,
      title: 'MCP',
      intro: '快速配置，随时调用',
      router: '/community/mcp',
    },
  ];

  // 渲染单个导航卡片 - 单 return 保证
  const renderNavItem = (item: any) => {
    return (
      <div
        key={item.title}
        className="group relative cursor-pointer overflow-hidden rounded-xl border border-slate-800 shadow-md h-28 hover:border-slate-700 transition-all duration-300"
        onClick={() => router.push(item.router)}
      >
        {/* 背景图 */}
        <img
          src={item.bg}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          alt={item.title}
        />

        {/* 标题与描述 */}
        <div className="absolute inset-0 flex flex-col justify-between">
          <p className="pr-10 pl-3.5 pt-3.5 text-[10px] text-slate-100 font-normal leading-normal line-clamp-2">
            {item.intro}
          </p>
          <div className="flex items-center pl-3.5 pb-3">
            <span className="inline-flex items-center gap-1.5 text-center py-1.5 px-4 bg-slate-500 rounded-lg text-[10px] text-white font-medium select-none transition-colors group-hover:bg-slate-400">
              {item.title}
            </span>
          </div>
        </div>
      </div>
    );
  };

  // 主体渲染 - 单 return 保证
  const renderMainContent = () => {
    return (
      <div className="grid grid-cols-2 gap-3 mt-4">{navItems.map(item => renderNavItem(item))}</div>
    );
  };

  return renderMainContent();
}
