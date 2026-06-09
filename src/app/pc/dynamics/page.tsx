'use client';
import React, { useEffect, useState, useRef } from 'react';
import DynamicItem from '@/components/pc/models/dynamic/DynamicItem';
import { fetchDynamics } from '@/services/dynamicService';
import { formatTime } from '@/utils/utils';
import { getDynamicSubTypeName, getDynamicJumpUrl } from '@/utils/enums';
// import { useRouter } from 'next/navigation';
import { useDynamicStore } from '@/store/dynamicStore';

export default function DynamicsPage() {
  // const router = useRouter();
  const [dynamics, setDynamics] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const { clearUnread } = useDynamicStore();
  const pageLoadedRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadingSentinelRef = useRef<HTMLDivElement>(null);

  const PAGE_SIZE = 20;

  const loadDynamics = async (cursorId: number = -1) => {
    if (loading) return;
    try {
      setLoading(true);
      if (cursorId === -1) {
        setInitialLoading(true);
      }

      const res = await fetchDynamics({
        cursor_id: cursorId,
        forward: false,
        page_size: PAGE_SIZE,
      });

      const newDynamics = res?.dynamics || [];
      if (cursorId === -1) {
        setDynamics(newDynamics);
      } else {
        setDynamics(prev => [...prev, ...newDynamics]);
      }

      setHasMore(newDynamics.length === PAGE_SIZE);

      // 加载完成后清除红点提示
      if (cursorId === -1 && !pageLoadedRef.current) {
        clearUnread();
        pageLoadedRef.current = true;
      }
    } catch (error) {
      console.error('Failed to load dynamics:', error);
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    loadDynamics(-1);
  }, []);

  // 监听加载哨兵
  useEffect(() => {
    if (initialLoading || !hasMore) return;

    const options = {
      root: null,
      rootMargin: '100px',
      threshold: 0.1,
    };

    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !loading) {
        const lastItem = dynamics[dynamics.length - 1];
        if (lastItem) {
          loadDynamics(lastItem.id);
        }
      }
    }, options);

    if (loadingSentinelRef.current) {
      observerRef.current.observe(loadingSentinelRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [initialLoading, hasMore, loading, dynamics]);

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center py-10 px-4">
      {/* 限制最大宽度并居中 */}
      <div className="w-full max-w-[850px] flex flex-col items-center">
        {initialLoading ? (
          <div className="flex justify-center items-center py-40">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
          </div>
        ) : dynamics.length > 0 ? (
          <>
            {dynamics.map((item, index) => (
              <React.Fragment key={item.id || index}>
                <DynamicItem
                  name={item.user_name || item.user?.nickname || '用户'}
                  avatar={item.user_avatar || item.user?.avatar}
                  updateTime={formatTime(item.created_at)}
                  typeTag={
                    item.related_type === 'creation'
                      ? '作品'
                      : getDynamicSubTypeName(item.related_sub_type)
                  }
                  title={item.title || '新动态'}
                  description={item.content || ''}
                  coverImage={item.cover_url}
                  isVideo={item.is_video}
                  relatedSubNames={item.related_sub_names}
                  relatedSubType={item.related_sub_type}
                  onClick={() => {
                    let url = getDynamicJumpUrl(item.related_sub_type, item.related_id);
                    // 处理作品类型跳转
                    if (item.related_type === 'creation' && item.related_id) {
                      url = `/creation?path=creation&creationId=${item.related_id}`;
                    }

                    if (!url && item.related_type === 'bizy_model' && item.related_id) {
                      url = `/community/models/publicity/${item.related_id}`;
                    }

                    if (url) {
                      if (item.related_sub_ids && item.related_sub_ids.length > 0) {
                        url += `#vId=${item.related_sub_ids[0]}`;
                      }
                      window.open(url, '_blank');
                    }
                  }}
                  onUserClick={() => {
                    if (item.user_id) {
                      window.open(`/userspace/${item.user_id}`, '_blank');
                    }
                  }}
                />
                {/* 显示“以上为新消息”分割线 */}
                {item.unread && dynamics[index + 1] && !dynamics[index + 1].unread && (
                  <div className="w-full flex items-center gap-4 my-8">
                    <div className="flex-1 h-[1px] bg-[#5270A1]"></div>
                    <span className="text-[#94A3B8] text-[14px] font-medium px-2 py-1">
                      以上为新消息
                    </span>
                    <div className="flex-1 h-[1px] bg-[#5270A1]"></div>
                  </div>
                )}
              </React.Fragment>
            ))}

            {/* 加载更多哨兵 */}
            <div
              ref={loadingSentinelRef}
              className="w-full h-20 flex items-center justify-center mt-4"
            >
              {loading && (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-[#1e293b] border-t-[#6e29f6] rounded-full animate-spin" />
                  <span className="text-[#94A3B8] text-sm">正在加载更多...</span>
                </div>
              )}
              {!hasMore && dynamics.length > 5 && (
                <span className="text-[#334155] text-xs">没有更多内容了</span>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-40 text-center">
            <div className="text-[#94A3B8] text-lg mb-2 font-medium">暂无最新动态</div>
            <p className="text-[#334155] text-sm max-w-[300px]">
              关注有趣的创作者或者加入热门社区，在这里发现更多灵感。
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
