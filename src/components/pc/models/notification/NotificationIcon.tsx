'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useNotificationStore } from '@/store/notificationStore';
import bellIcon from '@/assets/images/mdi-light--bell.svg';
import NotificationList from './NotificationList';
import { cn } from '@/lib/utils';

interface NotificationIconProps {
  className?: string;
}

export default function NotificationIcon({ className }: NotificationIconProps) {
  const { unreadCount, fetchUnreadCount, markAsRead } = useNotificationStore();
  const [isListOpen, setIsListOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 定期刷新未读消息数量
  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000); // 60秒刷新一次

    const handleNotificationsReadAll = () => {
      markAsRead();
    };
    document.addEventListener('notificationsReadAll', handleNotificationsReadAll);

    return () => {
      clearInterval(interval);
      document.removeEventListener('notificationsReadAll', handleNotificationsReadAll);
    };
  }, [fetchUnreadCount, markAsRead]);

  // 处理通知已读后更新未读数量
  const handleNotificationRead = useCallback(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // 处理鼠标悬停事件
  const handleMouseEnter = () => {
    setIsListOpen(true);
  };

  const handleMouseLeave = () => {
    setIsListOpen(false);
  };

  useEffect(() => {
    const handleCloseNotificationList = () => {
      setIsListOpen(false);
    };

    document.addEventListener('closeNotificationList', handleCloseNotificationList);

    return () => {
      document.removeEventListener('closeNotificationList', handleCloseNotificationList);
    };
  }, []);

  return (
    <div
      className="relative"
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className={cn('cursor-pointer relative', className)}>
        <Image src={bellIcon} alt="通知" width={20} height={20} />
        {unreadCount > 0 && (
          <div className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-2 h-2"></div>
        )}
      </div>

      <div
        className={`absolute right-0 top-full mt-2 z-50 transition-all duration-200 ${isListOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      >
        <NotificationList onNotificationRead={handleNotificationRead} />
      </div>
    </div>
  );
}
