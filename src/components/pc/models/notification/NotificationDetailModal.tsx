'use client';
import { useState, useEffect, useRef } from 'react';
import { NotificationItem, NotificationType } from './types';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';

interface NotificationDetailModalProps {
  notification: NotificationItem | null;
  isOpen: boolean;
  onClose: () => void;
  onMarkAsRead: (id: number) => void;
}

export default function NotificationDetailModal({
  notification,
  isOpen,
  onClose,
  onMarkAsRead,
}: NotificationDetailModalProps) {
  const [mounted, setMounted] = useState(false);
  const markRef = useRef(onMarkAsRead);

  // 客户端挂载检测
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    markRef.current = onMarkAsRead;
  }, [onMarkAsRead]);

  useEffect(() => {
    const id = notification?.id;
    const alreadyRead = !!notification?.read;
    if (id && isOpen && !alreadyRead) {
      markRef.current(id);
    }
  }, [notification?.id, isOpen, notification?.read]);

  if (!isOpen || !notification || !mounted) {
    return null;
  }

  // 格式化时间
  const formatTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // 获取通知类型名称
  const getNotificationTypeName = (type: number) => {
    switch (type) {
      case NotificationType.SYSTEM:
        return '系统通知';
      case NotificationType.PAYMENT:
        return '账单通知';
      case NotificationType.REVIEW:
        return '审核结果';
      case NotificationType.SYSTEM_PAYMENT:
        return '系统通知';
      case NotificationType.USER_LIKE:
        return '收到的点赞';
      case NotificationType.USER_FORK:
        return '用户收藏';
      default:
        return '通知';
    }
  };

  // 阻止事件冒泡
  const stopPropagation = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  // 模态框内容
  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-70"
      onClick={onClose}
      style={{ top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <div
        className="relative bg-slate-900 border border-slate-800 rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto m-4 scrollbar-custom"
        onClick={stopPropagation}
      >
        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">消息详情</h1>
        </div>

        <div className="flex justify-between items-start mb-4">
          <span className="text-sm bg-slate-800 px-3 py-1 rounded-full text-slate-300">
            {getNotificationTypeName(notification.type)}
          </span>
          <span className="text-sm text-slate-500">{formatTime(notification.created_at)}</span>
        </div>

        <h2 className="text-xl font-semibold text-white mb-6">{notification.title}</h2>

        {notification.sender_name && (
          <div className="text-sm text-slate-400 mb-4">发送者: {notification.sender_name}</div>
        )}

        <div className="markdown-content text-slate-300">
          <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
            {notification.content || ''}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );

  // 将模态框渲染到document.body
  return createPortal(modalContent, document.body);
}
