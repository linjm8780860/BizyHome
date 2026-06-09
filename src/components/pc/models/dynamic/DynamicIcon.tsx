'use client';
import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamicIcon from '@/assets/images/user_space/dynamic.svg';
import { cn } from '@/lib/utils';
import { useDynamicStore } from '@/store/dynamicStore';
import VTooltip from '@/components/pc/models/vTooltip';

interface DynamicIconProps {
  className?: string;
}

export default function DynamicIcon({ className }: DynamicIconProps) {
  const { unreadCount, fetchUnreadCount, clearUnread } = useDynamicStore();

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000); // 60秒刷新一次
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  return (
    <VTooltip content="动态" side="bottom">
      <Link
        href="/dynamics"
        target="_blank"
        onClick={clearUnread}
        className={cn('relative cursor-pointer flex items-center', className)}
      >
        <Image src={dynamicIcon} alt="动态" width={20} height={20} />
        {unreadCount > 0 && (
          <div className="absolute -top-1 -right-1 bg-red-500 rounded-full w-2 h-2"></div>
        )}
      </Link>
    </VTooltip>
  );
}
