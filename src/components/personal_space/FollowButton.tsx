'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useUserspaceStore } from '@/store/userspaceStore';
import { useToast } from '@/components/ui/use-toast';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/store/userStore';
import { useUiStore } from '@/store/uiStore';
import { useDynamicStore } from '@/store/dynamicStore';
// import { useRouter } from 'next/navigation';

interface FollowButtonProps {
  targetUserId: string;
  initialFollowed: boolean;
  className?: string;
  onFollowChange?: (isFollowed: boolean) => void;
}

export default function FollowButton({
  targetUserId,
  initialFollowed,
  className,
  onFollowChange,
}: FollowButtonProps) {
  const [loading, setLoading] = useState(false);
  const [isFollowed, setIsFollowed] = useState(initialFollowed);
  const { toggleFollow } = useUserspaceStore();
  const { metadata: currentUser } = useUserStore();
  const { toast } = useToast();
  // const router = useRouter();
  const openLoginDialog = useUiStore(state => state.openLoginDialog);

  // 如果是自己，不显示关注按钮
  if (currentUser?.id === targetUserId) {
    return null;
  }

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();

    //未登录则打开登录弹窗
    if (!currentUser) {
      openLoginDialog();
      return;
    }

    setLoading(true);
    try {
      const success = await toggleFollow(targetUserId);
      if (success) {
        const newStatus = !isFollowed;
        setIsFollowed(newStatus);
        onFollowChange?.(newStatus);
        // 成功关注/取消关注后，由于后端es延迟， 2 秒强制刷新动态未读数
        setTimeout(() => {
          useDynamicStore.getState().fetchUnreadCount(true);
        }, 2000);

        toast({
          title: newStatus ? '关注成功' : '已取消关注',
          duration: 2000,
          className: 'bg-green-500/60 text-white border-green-600',
        });
      } else {
        throw new Error('操作失败');
      }
    } catch (error) {
      console.error('Toggle follow failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={isFollowed ? 'outline' : 'default'}
      size="sm"
      className={cn(
        'rounded-full transition-all duration-200 group w-24',
        isFollowed
          ? 'bg-transparent border-gray-600 text-gray-300 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/50'
          : 'bg-[#6E29F6] hover:bg-[#5a21cc] text-white',
        className
      )}
      onClick={handleFollow}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : isFollowed ? (
        <>
          <UserCheck className="w-4 h-4 mr-1" />
          <span className="group-hover:hidden">已关注</span>
          <span className="hidden group-hover:inline">取消关注</span>
        </>
      ) : (
        <>
          <UserPlus className="w-4 h-4 mr-1" />
          关注
        </>
      )}
    </Button>
  );
}
