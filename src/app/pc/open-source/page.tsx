'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import joinUsBg from '@/assets/images/open-source/join-us.svg';
import leftBackBg from '@/assets/images/open-source/left-back.svg';
import nullStateImg from '@/assets/images/open-source/null-state.webp';
import { useCallback, useEffect, useRef } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import type { OpenSourceProjectResp } from '@/types/openSourceProject';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';
import OpenSourceCard from '@/components/pc/openSource/OpenSourceCard';
import Image from 'next/image';

// 常量定义
function getSafeList(res: any | null): OpenSourceProjectResp[] {
  return res?.data?.list ?? [];
}

export default function OpenSourcePage() {
  // 容器引用
  const containerRef = useRef<HTMLDivElement>(null);

  // 无限滚动
  const {
    items: list,
    loading,
    loadingMore,
    hasMore,
    loadMore,
  } = useInfiniteScroll<OpenSourceProjectResp>({
    pageSize: 12,
    autoLoad: true,
    loadPage: async (page, pageSize) => {
      const res = await clientFetch('/x/v1/open_source_project', {
        method: 'GET',
        param: { current: page, page_size: pageSize },
      });

      if (res?.code === 20000) {
        return {
          items: getSafeList(res),
          total: res.data?.total,
          hasMore: (res.data?.current ?? 0) * pageSize < (res.data?.total ?? 0),
        };
      }

      return { items: [], total: 0, hasMore: false };
    },
    getItemId: item => item.id,
  });

  const isEmpty = !loading && list.length === 0;

  // 使用 useCallback 优化滚动处理函数
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;

    // 当滚动到距离底部小于阈值时加载更多
    if (distanceToBottom < 200 && hasMore && !loadingMore) {
      loadMore();
    }
  }, [hasMore, loadingMore, loadMore]);

  // 监听容器滚动事件
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return (
    <div
      ref={containerRef}
      className="h-full overflow-y-auto scrollbar-custom bg-slate-950/90 px-16"
    >
      <section className="rounded-2xl bg-slate-950/60 w-full relative">
        <div className="flex justify-between w-full">
          <div className="w-[420px] h-[160px] relative overflow-hidden rounded-2xl">
            <Image
              src={leftBackBg}
              alt=""
              className="absolute inset-x-0 -top-3 h-[calc(100%+12px)] w-full object-cover opacity-70"
            />
          </div>
          <Image className="mt-5" src={joinUsBg} width={420} height={140} alt="joinUsBg" />
        </div>
        <div className="absolute top-0 left-0 w-full h-full flex justify-between items-center">
          <div className="flex-1"></div>
          <div className="w-full flex-1 min-w-0 flex flex-col items-center justify-center text-center mt-8">
            <h1 className="text-[32px] font-semibold text-slate-50">BizyAir 生态社区</h1>
            <p className="mt-3 text-base text-slate-400 no-wrap">
              众多优秀的项目基于 BizyAir API 二次开发，BizyAir 为 AIGC
              社区提供稳定、强大、快速、智能的底层能力。
            </p>
          </div>
          <aside className="flex-1 w-full rounded-2xl px-8">
            <div className="h-[82px]  items-end  flex flex-col">
              <h2 className="font-semibold text-slate-50 mt-2">加入我们的项目</h2>
              <p className="text-sm text-slate-400 leading-6 mt-1">
                您将获得：价值1000元的BZ金币；可供300人使用的金币兑换券
              </p>
              <Link
                href="https://siliconflow.feishu.cn/share/base/form/shrcnDosnkpl2wZgn1JtllJI7oV"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-2 rounded-full bg-[#6E29F6] hover:bg-[#6E29F6]/90 transition-colors px-4 py-1 text-sm font-semibold text-white"
              >
                填写问卷
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="mt-10">
        {loading && list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40">
            <div className="w-10 h-10 border-4 border-slate-800 border-t-purple-600 rounded-full animate-spin mb-4" />
            <div className="text-slate-400 text-sm font-medium">加载中...</div>
          </div>
        ) : isEmpty ? (
          <div className="flex flex-1 items-center justify-center">
            <img width={400} height={400} src={nullStateImg.src} alt="暂无内容" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,420px)] gap-4 justify-center">
              {list.map(item => {
                return <OpenSourceCard key={item.id} item={item} />;
              })}
            </div>

            {loadingMore && (
              <div className="mt-6 text-center py-4">
                <p className="text-slate-400">加载更多...</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
