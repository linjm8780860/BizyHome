'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import HomeHead from '@/components/wap/homeHead';
import HomeFoot from '@/components/wap/homeFoot';
import WapNavlist from './WapNavlist';
import bizyairSloganBg from '@/assets/images/bizyair-slogan-bg.png';
import bizyairSlogan from '@/assets/images/bizyair-slogan.png';
import { clientFetch } from '@/utils/clientFetch';
import { useRouter } from 'next/navigation';
import { Github } from 'lucide-react';

import bizyairAdvertising_1 from '@/assets/images/bizyair-advertising/bizyair_advertising_1.png';
import bizyairAdvertising_2 from '@/assets/images/bizyair-advertising/bizyair_advertising_2.png';
import bizyairAdvertising_3 from '@/assets/images/bizyair-advertising/bizyair_advertising_3.png';
import bizyairAdvertising_4 from '@/assets/images/bizyair-advertising/bizyair_advertising_4.png';
import bizyairAdvertising_5 from '@/assets/images/bizyair-advertising/bizyair_advertising_5.png';

import Slideshow from '@/app/pc/home/slideshow';
import ModelCard from '@/app/wap/community/components/ModelCard';
import McpCard from '@/app/wap/community/components/McpCard';

export default function HomePage() {
  const router = useRouter();
  const [selectedData, setSelectedData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // 异步获取精选资产数据
  const fetchSelectedData = async () => {
    try {
      const res = await clientFetch('/x/v1/bizy_models/query/selected', { method: 'GET' });
      if (res?.data) {
        setSelectedData(res.data);
      }
    } catch (e: any) {
      // 避免真机浏览器劫持 console.error 传入原生错误对象引发的 apply 崩溃
      console.log('Failed to fetch selected data for WAP home:', e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSelectedData();
  }, []);

  // 渲染单个精选内容卡片（完美复用列表页的卡片组件） - 单 return 保证
  const renderCard = (item: any, type: string) => {
    const handleCardClick = (id: string, cardType: string) => {
      if (cardType === 'mcps') {
        router.push(`/community/mcp/${id}`);
      } else if (cardType === 'applications') {
        router.push(`/community/app/${id}`);
      } else if (cardType === 'workflows') {
        router.push(`/community/models/publicity/${id}`);
      } else {
        router.push(`/community/models/publicity/${id}`);
      }
    };

    const renderCardBody = () => {
      if (type === 'mcps') {
        const mcpItem = {
          ...item,
          description: item.description || item.intro || '',
          intro: item.intro || item.description || '',
        };
        return <McpCard server={mcpItem} onClick={id => handleCardClick(id, type)} />;
      }

      const modelItem = {
        ...item,
        type:
          type === 'applications'
            ? 'Application'
            : type === 'workflows'
              ? 'Workflow'
              : item.type || 'Model',
      };
      return <ModelCard model={modelItem} onClick={id => handleCardClick(id, type)} />;
    };

    return (
      <div key={item.id} className="min-w-0 w-full h-full">
        {renderCardBody()}
      </div>
    );
  };

  // 渲染单个内容板块（包含板块头和两行两列网格卡片） - 单 return 保证
  const renderSection = (type: string, config: any) => {
    const list = selectedData?.[type]?.list || [];
    const displayList = list.slice(0, 4); // 限制最多只展示 4 个，实现两行两列

    return (
      <div key={type} className="pt-6 pb-2 border-b border-[#1e293b]/60">
        {/* 板块头部 */}
        <div className="flex flex-col mb-3.5">
          <h3 className="text-base font-bold text-slate-100">{config.title}</h3>
          <div className="flex items-center justify-between mt-0.5">
            <span className="text-[10px] text-slate-400">{config.hint}</span>
            <button
              onClick={() => router.push(config.router)}
              className="text-[10px] text-slate-400 font-bold hover:text-white whitespace-nowrap ml-2"
            >
              探索更多 &gt;
            </button>
          </div>
        </div>

        {/* 卡片网格（两行两列） */}
        {loading ? (
          <div className="flex items-center justify-center h-28">
            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-purple-500"></div>
          </div>
        ) : displayList.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {displayList.map((item: any) => renderCard(item, type))}
          </div>
        ) : (
          <div className="h-20 bg-slate-900/35 border border-dashed border-slate-800 rounded-lg flex items-center justify-center text-[10px] text-slate-500 italic">
            暂无推荐内容
          </div>
        )}
      </div>
    );
  };

  // 主体渲染 - 单 return 保证
  const renderMainContent = () => {
    const sectionMap = {
      applications: {
        title: 'AI应用',
        hint: '基于ComfyUI工作流打造，即开即用',
        router: '/community/app',
      },
      models: {
        title: '模型服务',
        hint: '最新模型，等你使用',
        router: '/community/models',
      },
      workflows: {
        title: '精选工作流',
        hint: '来自全球专业创作者的分享',
        router: '/community/workflows',
      },
      mcps: {
        title: 'MCP服务器',
        hint: '快速配置，随时调用',
        router: '/community/mcp',
      },
    };

    return (
      <div className="min-h-screen bg-[#020617] text-white pb-0 flex flex-col justify-between">
        <div>
          <HomeHead />

          {/* Slogan 主视觉背景 */}
          <div className="relative px-4 pt-4 overflow-hidden border-b border-[#1e293b]/40">
            <Image
              src={bizyairSloganBg}
              height={300}
              alt="bg"
              className="absolute w-full h-[300px] object-contain object-top top-0 left-0 opacity-40 pointer-events-none"
            />
            <div className="relative z-10 text-center py-6">
              <Image
                className="mx-auto block w-[260px] h-auto object-contain"
                src={bizyairSlogan}
                alt="BizyAir 在线运行 ComfyUI"
                width={260}
                height={70}
              />
              <h2 className="text-[13px] text-slate-200 mt-4 font-medium leading-relaxed max-w-[280px] mx-auto">
                打破硬件束缚，将云端 GPU 资源与本地 ComfyUI 无缝连接，解决本地算力不足问题
              </h2>
            </div>
          </div>

          {/* 轮播图 Slideshow */}
          <div className="px-4 mt-4">
            <Slideshow />
          </div>

          {/* 四个卡片入口（WapNavlist：两行两列） */}
          <div className="px-4 mt-2">
            <WapNavlist />
          </div>

          {/* 精选内容四大块（全部支持两行两列展示） */}
          <div className="px-4 mt-4 space-y-2">
            {Object.entries(sectionMap).map(([type, config]) => renderSection(type, config))}
          </div>

          {/* BizyAirPlus ComfyUI 插件栏 */}
          <div className="px-4 pt-6 pb-4 border-b border-[#1e293b]/60 flex flex-col">
            <h3 className="text-base font-bold text-slate-100">BizyAirPlus ComfyUI插件</h3>
            <div className="flex items-center justify-between mt-1">
              <p className="text-[10px] text-slate-400 leading-relaxed pr-2">
                将云端GPU资源与本地Comfy UI无缝连接，开启“AI 创作新范式”
              </p>
              <a
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:text-white hover:bg-slate-900 transition-colors whitespace-nowrap"
                href="https://github.com/siliconflow/BizyAirPlus"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>立即使用</span>
                <Github className="w-3.5 h-3.5" />
                <span>&gt;</span>
              </a>
            </div>
          </div>

          {/* 五张满宽广告图 */}
          <div className="flex flex-col pt-4 pb-4">
            <Image
              className="w-full h-auto"
              src={bizyairAdvertising_1}
              alt=""
              quality={100}
              unoptimized
            />
            <Image
              className="w-full h-auto"
              src={bizyairAdvertising_2}
              alt=""
              quality={100}
              unoptimized
            />
            <Image
              className="w-full h-auto"
              src={bizyairAdvertising_3}
              alt=""
              quality={100}
              unoptimized
            />
            <Image
              className="w-full h-auto"
              src={bizyairAdvertising_4}
              alt=""
              quality={100}
              unoptimized
            />
            <Image
              className="w-full h-auto"
              src={bizyairAdvertising_5}
              alt=""
              quality={100}
              unoptimized
            />
          </div>

          {/* BizyAir 生态社区已在此页隐藏 */}
        </div>

        <HomeFoot />
      </div>
    );
  };

  return renderMainContent();
}
