'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { NotificationItem, NotificationType, NotificationsResponse } from './types';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import NotificationDetailModal from './NotificationDetailModal';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';

interface NotificationListProps {
  onNotificationRead: () => void;
}

export default function NotificationList({ onNotificationRead }: NotificationListProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastPmId, setLastPmId] = useState(0);
  const [lastBroadcastId, setLastBroadcastId] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 获取通知列表
  const fetchNotifications = async (isLoadMore = false) => {
    try {
      setLoading(true);
      const params: any = { page_size: 10 };

      if (isLoadMore) {
        params.last_pm_id = lastPmId;
        params.last_broadcast_id = lastBroadcastId;
      }

      const response = await clientFetch('/x/v1/notifications', { param: params });

      if (response && response.data) {
        const data = response.data as NotificationsResponse;
        if (isLoadMore) {
          setNotifications([...notifications, ...data.notifications]);
        } else {
          setNotifications(data.notifications);
        }
        setHasMore(data.has_more);
        setLastPmId(data.last_pm_id);
        setLastBroadcastId(data.last_broadcast_id);
      }
    } catch (error) {
      console.error('获取通知列表失败', error);
    } finally {
      setLoading(false);
    }
  };

  // 标记消息为已读
  const markAsRead = async (ids: number[]) => {
    if (!ids.length) return;

    try {
      await clientFetch('/x/v1/notifications/read', {
        method: 'POST',
        body: { ids },
      });

      // 更新本地状态
      setNotifications(
        notifications.map(item => (ids.includes(item.id) ? { ...item, read: true } : item))
      );
      // 通知父组件更新未读数
      onNotificationRead();
    } catch (error) {
      console.error('标记已读失败', error);
    }
  };

  // 标记所有消息为已读
  const markAllAsRead = async () => {
    try {
      await clientFetch('/x/v1/notifications/read_all', {
        method: 'POST',
      });
      setNotifications(notifications.map(item => ({ ...item, read: true })));
      // 通知父组件更新未读数
      onNotificationRead();
      // 触发全局通知已读事件，立即更新小红点状态
      const event = new CustomEvent('notificationsReadAll');
      document.dispatchEvent(event);
    } catch (error) {
      console.error('标记全部已读失败', error);
    }
  };

  // 处理通知点击
  const handleNotificationClick = (notification: NotificationItem) => {
    // 设置选中的通知并打开模态框
    setSelectedNotification(notification);
    setIsModalOpen(true);
    // 关闭通知列表悬浮显示，确保模态框在页面中央显示
    const event = new CustomEvent('closeNotificationList');
    document.dispatchEvent(event);
  };

  // 关闭模态框
  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  // 模态框中标记通知为已读（同步选中项状态，防止重复触发）
  const handleMarkAsRead = useCallback(
    (id: number) => {
      markAsRead([id]);
      setSelectedNotification(prev => (prev && prev.id === id ? { ...prev, read: true } : prev));
    },
    [markAsRead]
  );

  // 加载更多
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchNotifications(true);
    }
  };

  // 监听滚动加载更多
  const handleScroll = () => {
    if (!listRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = listRef.current;
    if (scrollTop + clientHeight >= scrollHeight - 50 && !loading && hasMore) {
      loadMore();
    }
  };

  // 格式化时间
  const formatTime = (dateStr: string) => {
    try {
      return formatDistanceToNow(new Date(dateStr), {
        addSuffix: true,
        locale: zhCN,
      });
    } catch {
      return dateStr;
    }
  };

  // 获取通知类型名称
  const getNotificationTypeName = (type: NotificationType) => {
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

  // 跳转到通知页面
  const goToNotificationPage = () => {
    window.open('/pc/notify', '_blank');
  };

  // 初始加载
  useEffect(() => {
    fetchNotifications();

    // 监听全局通知已读事件
    const handleNotificationsReadAll = () => {
      setNotifications(prev => prev.map(item => ({ ...item, read: true })));
      onNotificationRead();
    };
    document.addEventListener('notificationsReadAll', handleNotificationsReadAll);
    return () => {
      document.removeEventListener('notificationsReadAll', handleNotificationsReadAll);
    };
  }, []); // 移除 onNotificationRead 依赖项

  return (
    <>
      <div
        className="w-96 max-h-[450px] bg-slate-900 border border-slate-800 rounded-md shadow-lg overflow-hidden flex flex-col"
        ref={listRef}
      >
        <div className="flex justify-between items-center p-3 border-b border-slate-800">
          <h3 className="text-white text-base font-medium">消息通知</h3>
          <button onClick={markAllAsRead} className="text-xs text-slate-400 hover:text-slate-200">
            全部已读
          </button>
        </div>

        <div
          className="overflow-y-auto max-h-[340px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent flex-1"
          onScroll={handleScroll}
        >
          {notifications?.length > 0 ? (
            <ul>
              {notifications.map(notification => (
                <li
                  key={notification.id}
                  className="p-3 border-b border-slate-800 cursor-pointer hover:bg-slate-800/50 relative"
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs text-slate-400">
                      {getNotificationTypeName(notification.type)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatTime(notification.created_at)}
                    </span>
                  </div>
                  <h4 className="text-sm text-white mb-1 truncate">{notification.title}</h4>
                  <div className="text-xs text-slate-400 line-clamp-2 markdown-content-compact">
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                      {notification.content || ''}
                    </ReactMarkdown>
                  </div>
                  {!notification.read && (
                    <span className="block w-2 h-2 rounded-full bg-red-500 absolute top-1/2 -translate-y-1/2 right-3"></span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <p>暂无消息</p>
            </div>
          )}

          {loading && <div className="py-4 text-center text-slate-500 text-xs">加载中...</div>}
        </div>

        <div className="p-3 border-t border-slate-800 flex justify-center bg-slate-900">
          <button
            onClick={goToNotificationPage}
            className="px-6 py-2 bg-[#5a22cc] hover:bg-[#5a22cc]/90 text-white rounded-md text-sm font-medium transition-colors w-full max-w-[200px]"
          >
            查看全部
          </button>
        </div>

        <style jsx>{`
          /* 自定义滚动条样式 */
          .scrollbar-thin::-webkit-scrollbar {
            width: 6px;
          }
          .scrollbar-thumb-slate-700::-webkit-scrollbar-thumb {
            background-color: #334155;
            border-radius: 3px;
          }
          .scrollbar-track-transparent::-webkit-scrollbar-track {
            background-color: transparent;
          }
          /* Firefox 滚动条样式 */
          .scrollbar-thin {
            scrollbar-width: thin;
            scrollbar-color: #334155 transparent;
          }
          /* Markdown 内容样式 - 紧凑版 */
          .markdown-content-compact :global(p) {
            margin: 0;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          .markdown-content-compact :global(a) {
            color: #60a5fa;
            text-decoration: none;
          }
          .markdown-content-compact :global(a:hover) {
            text-decoration: underline;
          }
          .markdown-content-compact :global(code) {
            background-color: rgba(100, 116, 139, 0.2);
            padding: 0.125rem 0.25rem;
            border-radius: 0.25rem;
            font-size: 0.875em;
          }
          .markdown-content-compact :global(strong) {
            font-weight: 600;
          }
          .markdown-content-compact :global(em) {
            font-style: italic;
          }
        `}</style>
      </div>

      {/* 通知详情模态框 */}
      <NotificationDetailModal
        notification={selectedNotification}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onMarkAsRead={handleMarkAsRead}
      />
    </>
  );
}
