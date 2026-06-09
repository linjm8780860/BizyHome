'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import {
  NotificationItem,
  NotificationType,
  UnreadCountResponse,
  NotificationDetailModal,
} from '@/components/pc/models/notification';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import HomeHead from '@/components/pc/models/homeHead';
import { useNotificationStore } from '@/store/notificationStore';
import { useRouter, usePathname } from 'next/navigation';
import Cookies from 'js-cookie';
import Sidebar from '@/components/pc/models/Sidebar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
// 通知页面的Tab类型
type TabType = 'all' | 'system' | 'favorite' | 'like';

// 阅读状态类型
type ReadStatusType = 'all' | 'read' | 'unread';

export default function NotifyPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { fetchUnreadCount } = useNotificationStore();
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [readStatus, setReadStatus] = useState<ReadStatusType>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [lastPmId, setLastPmId] = useState(0);
  const [lastBroadcastId, setLastBroadcastId] = useState(0);
  const [unreadCounts, setUnreadCounts] = useState<{ [key: number]: number }>({});
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 获取未读消息数量
  const fetchUnreadCountDetail = async () => {
    try {
      const response = await clientFetch('/x/v1/notifications/unread_count');

      if (response && response.data) {
        const data = response.data as UnreadCountResponse;
        if (data.types && data.counts && Array.isArray(data.types) && Array.isArray(data.counts)) {
          const countsMap: { [key: number]: number } = {};
          let total = 0;

          data.types.forEach((type, index) => {
            countsMap[type] = data.counts![index];
            total += data.counts![index];
          });

          setUnreadCounts(countsMap);
          setTotalUnreadCount(total);
        }
      }
    } catch (error) {
      console.error('获取未读通知数量失败', error);
    }
  };

  // 获取通知列表
  const fetchNotifications = async (
    isLoadMore = false,
    tabType: TabType = activeTab,
    status: ReadStatusType = readStatus
  ) => {
    if (loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);

    const params: any = { page_size: 20 };

    if (isLoadMore) {
      params.last_pm_id = lastPmId;
      params.last_broadcast_id = lastBroadcastId;
    }

    // 根据不同的Tab设置不同的类型参数
    switch (tabType) {
      case 'system':
        params.types = [
          NotificationType.SYSTEM,
          NotificationType.PAYMENT,
          NotificationType.REVIEW,
          NotificationType.SYSTEM_PAYMENT,
        ];
        break;
      case 'favorite':
        params.types = [NotificationType.USER_FORK];
        break;
      case 'like':
        params.types = [NotificationType.USER_LIKE];
        break;
      default:
        break;
    }

    // 已读/未读筛选
    if (status !== 'all') {
      params.read_status = status === 'read' ? 'true' : 'false';
    }

    const response = await clientFetch('/x/v1/notifications', { param: params });

    if (response && response.data) {
      const data = response.data;
      const newNotifications = data.notifications || [];

      if (isLoadMore) {
        setNotifications(prev => [...prev, ...newNotifications]);
      } else {
        setNotifications(newNotifications);
      }
      setHasMore(newNotifications.length >= params.page_size);
      setLastPmId(data.last_pm_id);
      setLastBroadcastId(data.last_broadcast_id);
    }

    setLoading(false);
    loadingRef.current = false;
  };

  // 标记消息为已读
  const markAsRead = async (ids: number[]) => {
    if (!ids.length) return;

    await clientFetch('/x/v1/notifications/read', {
      method: 'POST',
      body: { ids },
    });

    setNotifications(prev =>
      prev.map(item => (ids.includes(item.id) ? { ...item, read: true } : item))
    );
    fetchUnreadCountDetail();
    fetchUnreadCount();
  };

  // 标记所有消息为已读
  const markAllAsRead = async () => {
    await clientFetch('/x/v1/notifications/read_all', {
      method: 'POST',
    });

    setNotifications(prev => prev.map(item => ({ ...item, read: true })));
    fetchUnreadCountDetail();
    fetchUnreadCount();

    const event = new CustomEvent('notificationsReadAll');
    document.dispatchEvent(event);
  };

  // 处理通知点击
  const handleNotificationClick = (notification: NotificationItem) => {
    setSelectedNotification(notification);
    setIsModalOpen(true);
  };

  // 关闭模态框
  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleMarkAsRead = useCallback(
    (id: number) => {
      markAsRead([id]);
      setSelectedNotification(prev => (prev && prev.id === id ? { ...prev, read: true } : prev));
    },
    [markAsRead]
  );

  // 滚动处理
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = target;

    // 距离底部100px时触发加载
    if (scrollTop + clientHeight >= scrollHeight - 100 && !loadingRef.current && hasMore) {
      fetchNotifications(true);
    }
  };

  // 切换Tab
  const switchTab = (tab: TabType) => {
    setActiveTab(tab);
    setNotifications([]);
    setLastPmId(0);
    setLastBroadcastId(0);
    setHasMore(true);
    loadingRef.current = false;
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    fetchNotifications(false, tab, readStatus);
  };

  // 切换阅读状态
  const switchReadStatus = (status: ReadStatusType) => {
    setReadStatus(status);
    setNotifications([]);
    setLastPmId(0);
    setLastBroadcastId(0);
    setHasMore(true);
    loadingRef.current = false;
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    fetchNotifications(false, activeTab, status);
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
  const getNotificationTypeName = (type: number) => {
    switch (type) {
      case NotificationType.SYSTEM:
        return '系统通知';
      case NotificationType.PAYMENT:
        return '账单通知';
      case NotificationType.REVIEW:
        return '审核结果';
      case NotificationType.USER_LIKE:
        return '收到的点赞';
      case NotificationType.USER_FORK:
        return '用户收藏';
      case NotificationType.SYSTEM_PAYMENT:
        return '系统通知';
      default:
        return '通知';
    }
  };

  // 获取指定Tab的未读计数
  const getUnreadCountForTab = (tab: TabType) => {
    switch (tab) {
      case 'all':
        return totalUnreadCount;
      case 'system': {
        const systemCount =
          (unreadCounts[NotificationType.SYSTEM] || 0) +
          (unreadCounts[NotificationType.PAYMENT] || 0) +
          (unreadCounts[NotificationType.REVIEW] || 0) +
          (unreadCounts[NotificationType.SYSTEM_PAYMENT] || 0);
        return systemCount;
      }
      case 'favorite':
        return unreadCounts[NotificationType.USER_FORK] || 0;
      case 'like':
        return unreadCounts[NotificationType.USER_LIKE] || 0;
      default:
        return 0;
    }
  };

  // 首次挂载检查登录状态
  useEffect(() => {
    const authToken = Cookies.get('auth_token');
    if (!authToken) {
      router.push('/login');
      return;
    }
    fetchNotifications();
    fetchUnreadCountDetail();
    fetchUnreadCount();
  }, []);

  return (
    <div className="h-full bg-slate-950">
      <div className="fixed top-0 left-0 z-10 w-full">
        <HomeHead />
      </div>
      {/* 通知详情模态框 */}
      <NotificationDetailModal
        notification={selectedNotification}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onMarkAsRead={handleMarkAsRead}
      />
      <div className="flex relative h-full">
        {/* Sidebar - fixed position */}
        <div className="fixed top-16 left-0 z-10">
          <Sidebar showLogo={false} currentPath={pathname || ''} />
        </div>

        {/* Main content - with proper margin to avoid overlapping the sidebar */}
        <div
          className="w-full pl-[260px] pt-6
         pr-6 mx-auto max-w-[1400px] h-full flex flex-col"
        >
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-white">消息通知</h1>
            <button
              onClick={markAllAsRead}
              className="px-4 py-2 text-sm text-slate-300 hover:text-white border border-slate-700 rounded-md hover:border-slate-500 transition-colors"
            >
              全部标记为已读
            </button>
          </div>

          <div className="flex flex-wrap gap-4 mb-6">
            {/* 消息类型标签栏 */}
            <div className="flex border-b border-slate-800 flex-1">
              <button
                className={`px-6 py-3 text-sm relative ${activeTab === 'all' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchTab('all')}
              >
                全部
                {getUnreadCountForTab('all') > 0 && (
                  <span className="absolute top-1/2 -translate-y-1/2 -right-2 bg-red-500 text-white text-xs rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                    {getUnreadCountForTab('all')}
                  </span>
                )}
              </button>
              <button
                className={`px-6 py-3 text-sm relative ${activeTab === 'system' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchTab('system')}
              >
                系统通知
                {getUnreadCountForTab('system') > 0 && (
                  <span className="absolute top-1/2 -translate-y-1/2 -right-2 bg-red-500 text-white text-xs rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                    {getUnreadCountForTab('system')}
                  </span>
                )}
              </button>
              <button
                className={`px-6 py-3 text-sm relative ${activeTab === 'favorite' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchTab('favorite')}
              >
                用户收藏
                {getUnreadCountForTab('favorite') > 0 && (
                  <span className="absolute top-1/2 -translate-y-1/2 -right-2 bg-red-500 text-white text-xs rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                    {getUnreadCountForTab('favorite')}
                  </span>
                )}
              </button>
              <button
                className={`px-6 py-3 text-sm relative ${activeTab === 'like' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchTab('like')}
              >
                收到的点赞
                {getUnreadCountForTab('like') > 0 && (
                  <span className="absolute top-1/2 -translate-y-1/2 -right-2 bg-red-500 text-white text-xs rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                    {getUnreadCountForTab('like')}
                  </span>
                )}
              </button>
            </div>

            {/* 已读/未读筛选 */}
            <div className="flex border-b border-slate-800">
              <button
                className={`px-4 py-3 text-sm ${readStatus === 'all' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchReadStatus('all')}
              >
                全部
              </button>
              <button
                className={`px-4 py-3 text-sm ${readStatus === 'read' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchReadStatus('read')}
              >
                已读
              </button>
              <button
                className={`px-4 py-3 text-sm ${readStatus === 'unread' ? 'text-white border-b-2 border-[#5a22cc]' : 'text-slate-400 hover:text-slate-300'}`}
                onClick={() => switchReadStatus('unread')}
              >
                未读
              </button>
            </div>
          </div>

          {/* 通知列表 - 可滚动区域 */}
          <div
            ref={containerRef}
            className="flex-1 overflow-y-auto scrollbar-hidden space-y-4 pb-4"
            onScroll={handleScroll}
          >
            {notifications?.length > 0 ? (
              notifications.map(notification => (
                <div
                  key={notification.id}
                  className="p-4 bg-slate-900 border border-slate-800 rounded-lg cursor-pointer hover:bg-slate-800/50 relative"
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm text-slate-400">
                      {getNotificationTypeName(notification.type)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatTime(notification.created_at)}
                    </span>
                  </div>
                  <h3 className="text-lg text-white mb-2">{notification.title}</h3>
                  <div className="text-sm text-slate-400 markdown-content" style={{ padding: 0 }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                      {notification.content || ''}
                    </ReactMarkdown>
                  </div>
                  {!notification.read && (
                    <span className="block w-2 h-2 rounded-full bg-red-500 absolute top-1/2 -translate-y-1/2 right-4"></span>
                  )}
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                {loading ? (
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
                ) : (
                  <p>暂无消息</p>
                )}
              </div>
            )}

            {loading && notifications.length > 0 && (
              <div className="w-full h-20 flex items-center justify-center mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-[#1e293b] border-t-[#6e29f6] rounded-full animate-spin" />
                </div>
              </div>
            )}

            {!hasMore && notifications.length > 0 && (
              <div className="py-8 text-center text-slate-500">没有更多消息了</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
