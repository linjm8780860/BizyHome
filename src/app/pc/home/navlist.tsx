'use client';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

// Backgrounds
// import bgQuickCreate from '@/assets/images/home-nav-lis-bg1.png';
import bgAiApp from '@/assets/images/home-nav-lis-bg2.png';
import bgWorkflow from '@/assets/images/home-nav-lis-bg3.png';
import bgModelService from '@/assets/images/home-nav-lis-bg4.png';
import bgModelLib from '@/assets/images/home-nav-lis-bg5.png';
import bgMcp from '@/assets/images/home-nav-lis-bg6.png';

// Icons
// import iconQuickCreate from '@/assets/images/playground/creation-icon.svg';
import iconAiApp from '@/assets/images/sidebar-6.svg';
import iconWorkflow from '@/assets/images/sidebar-5.svg';
import iconModelService from '@/assets/images/sidebar-7.svg';
import iconModelLib from '@/assets/images/sidebar-4.svg';
import iconMcp from '@/assets/images/MCP.svg';

export default function Navlist() {
  const router = useRouter();

  const activeIndex = 0;

  const items: {
    title: string;
    subtitle: string;
    bg: any;
    icon: any;
    onClick: () => void;
    btnText: string;
    badge?: string;
  }[] = [
    // {
    //   title: '快捷创作',
    //   subtitle: '多种模型一键切换',
    //   bg: bgQuickCreate,
    //   icon: iconQuickCreate,
    //   badge: 'New',
    //   onClick: () => {
    //     router.push('/pc/playground?media_type=image');
    //   },
    //   btnText: '立即体验',
    // },
    {
      title: '模型服务',
      subtitle: '模型API快速调用',
      bg: bgModelService,
      icon: iconModelService,
      onClick: () => {
        window.open('/pc/modelzoo', '_blank');
      },
      btnText: '立即体验',
    },
    {
      title: 'AI应用',
      subtitle: '零门槛，即开即用',
      bg: bgAiApp,
      icon: iconAiApp,
      onClick: () => {
        router.push('/community?path=app');
      },
      btnText: '立即体验',
    },
    {
      title: '工作流',
      subtitle: '来自全球创作者的分享',
      bg: bgWorkflow,
      icon: iconWorkflow,
      onClick: () => {
        router.push('/community?path=publicity');
      },
      btnText: '立即体验',
    },

    {
      title: '模型库',
      subtitle: '上万种模型供你选择',
      bg: bgModelLib,
      icon: iconModelLib,
      onClick: () => {
        router.push('/community?path=models');
      },
      btnText: '立即体验',
    },
    {
      title: 'MCP',
      subtitle: '快速配置，一键调用',
      bg: bgMcp,
      icon: iconMcp,
      onClick: () => {
        router.push('/community?path=mcp');
      },
      btnText: '立即体验',
    },
  ];

  const listItems = items.map((item, idx) => {
    const isActive = idx === activeIndex;
    const itemContent = (
      <li
        key={idx}
        onClick={item.onClick}
        className={`relative h-[90px] border transition-all duration-300 ease-out cursor-pointer rounded-2xl overflow-hidden flex items-center min-w-0 group ${
          isActive
            ? 'flex-[2.2] bg-violet-600/[0.02] border-white/20'
            : 'flex-[1] bg-[#212121]/96 border-white/10 hover:border-white/20'
        }`}
        style={{
          backgroundImage: `url(${item.bg.src})`,
          backgroundSize: '105% 105%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          WebkitMaskImage: '-webkit-radial-gradient(white, black)', // 修复 Safari/Chrome 在动画期间 overflow:hidden 失效露出直角黑边的 Bug
          transform: 'translateZ(0)', // 开启 3D 硬件加速，确保动画流畅且圆角裁切稳定
        }}
      >
        {/* Expanded State */}
        <div
          className={`absolute left-0 top-0 h-full w-full flex items-center justify-between px-5 transition-all duration-300 ${
            isActive
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 translate-x-[-10px] pointer-events-none'
          }`}
        >
          <div className="flex flex-col justify-center h-full min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-medium text-white tracking-wide truncate">
                {item.title}
              </span>
              {item.badge && (
                <span className="text-[10px] px-1 py-0.2 bg-[#02f6f7] text-[#061c18] font-bold rounded-sm uppercase tracking-wider scale-90 origin-left shrink-0">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-xs text-slate-300 mt-1 font-normal tracking-wide truncate">
              {item.subtitle}
            </span>
          </div>

          <span className="shrink-0 px-3.5 py-1.5 bg-[#0bf6f7]/90 hover:bg-[#0bf6f7] text-black font-medium text-xs rounded-lg transition-colors shadow-lg shadow-[#0bf6f7]/20 whitespace-nowrap ml-2">
            {item.btnText}
          </span>
        </div>

        {/* Contracted State */}
        <div
          className={`absolute left-0 top-0 h-full w-full flex flex-col justify-center px-4 transition-all duration-300 ${
            isActive
              ? 'opacity-0 translate-x-[10px] pointer-events-none'
              : 'opacity-100 translate-x-0'
          }`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-sm font-medium text-white truncate">{item.title}</span>
            <ChevronRight className="w-4 h-4 text-white/70 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
          </div>
          <span className="text-[10px] text-slate-400 mt-1 font-normal tracking-wide truncate">
            {item.subtitle}
          </span>
        </div>
      </li>
    );
    return itemContent;
  });

  const res = (
    <div className="w-full mx-auto mt-16">
      <ul className="flex justify-start items-center gap-[10px]">{listItems}</ul>
    </div>
  );

  return res;
}
