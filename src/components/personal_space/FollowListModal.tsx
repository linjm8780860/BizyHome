'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/common/ui/dialog';
import { useUserspaceStore } from '@/store/userspaceStore';
import { FollowItem } from '@/types/userspace';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import FollowButton from './FollowButton';

interface FollowListModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  type: 'followers' | 'following';
  initialCount: number;
}

export default function FollowListModal({
  isOpen,
  onOpenChange,
  userId,
  type,
  initialCount,
}: FollowListModalProps) {
  const [list, setList] = useState<FollowItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { fetchFollowers, fetchFollowing } = useUserspaceStore();
  const router = useRouter();
  const observerTarget = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);

  const loadData = async (isAppend = false) => {
    if (loading || (!hasMore && isAppend)) return;

    setLoading(true);
    try {
      const nextPage = isAppend ? page + 1 : 1;
      const lastItem = isAppend && list.length > 0 ? list[list.length - 1] : undefined;
      const followAt = lastItem?.follow_at;

      let newData: FollowItem[] = [];
      if (type === 'followers') {
        newData = await fetchFollowers(userId, followAt, nextPage, pageSize);
      } else {
        newData = await fetchFollowing(userId, followAt, nextPage, pageSize);
      }

      setPage(nextPage);
      let updatedList: FollowItem[] = [];
      if (isAppend) {
        updatedList = [...list, ...newData];
      } else {
        updatedList = newData;
      }
      setList(updatedList);

      // 根据当前已加载数量和总数判断是否还有更多
      if (updatedList.length >= initialCount || newData.length === 0) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
    } catch (error) {
      console.error('Failed to load follow list:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setList([]);
      setHasMore(true);
      setPage(1);
      setLoading(false);
      isFirstLoad.current = true;
      loadData(false);
    }
  }, [isOpen, userId, type]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loading && !isFirstLoad.current) {
          loadData(true);
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loading]);

  // Reset first load flag after initial data
  useEffect(() => {
    if (list.length > 0) {
      isFirstLoad.current = false;
    }
  }, [list]);

  const handleUserClick = (targetId: string) => {
    onOpenChange(false);
    router.push(`/pc/userspace/${targetId}`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#1E1E2F] border-gray-800 text-white h-[600px] flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 border-b border-gray-800">
          <DialogTitle className="text-center text-lg font-medium">
            {type === 'followers' ? '粉丝列表' : '关注列表'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-0 scrollbar-custom">
          {list.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <p>暂无{type === 'followers' ? '粉丝' : '关注'}</p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-gray-800/50">
              {list.map((item, index) => {
                const targetId = item.user_id || item.follower_id || '';
                return (
                  <div
                    key={`${targetId}-${index}`}
                    className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors cursor-pointer"
                    onClick={() => handleUserClick(targetId)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10 border border-gray-700">
                        <AvatarImage
                          src={
                            item.avatar ||
                            'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'
                          }
                        />
                        <AvatarFallback>{item.user_name?.slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm text-white">{item.user_name}</span>
                      </div>
                    </div>

                    <div onClick={e => e.stopPropagation()}>
                      <FollowButton
                        targetUserId={targetId}
                        initialFollowed={!!item.followed} // 优先根据接口返回的followed字段呈现关注状态
                      />
                    </div>
                  </div>
                );
              })}

              {/* Loading indicator / Sentinel */}
              <div
                ref={observerTarget}
                className="h-10 flex items-center justify-center w-full py-4"
              >
                {loading && <Loader2 className="w-5 h-5 animate-spin text-purple-500" />}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
