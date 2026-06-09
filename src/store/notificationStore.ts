import { create } from 'zustand';
import { clientFetch } from '@/utils/clientFetch';

interface NotificationState {
  unreadCount: number;
  lastFetchTime: number;
  isLoading: boolean;
  fetchUnreadCount: () => Promise<void>;
  setUnreadCount: (count: number) => void;
  markAsRead: () => void;
}

// 缓存时间：30秒内不重复请求
const CACHE_DURATION = 30 * 1000;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  unreadCount: 0,
  lastFetchTime: 0,
  isLoading: false,

  fetchUnreadCount: async () => {
    const { lastFetchTime, isLoading } = get();
    const now = Date.now();

    // 如果正在加载或缓存未过期，则跳过请求
    if (isLoading || now - lastFetchTime < CACHE_DURATION) {
      return;
    }

    try {
      set({ isLoading: true });
      const response = await clientFetch('/x/v1/notifications/unread_count');

      if (response && response.data) {
        const data = response.data;
        if (data.counts && Array.isArray(data.counts)) {
          const totalUnread = data.counts.reduce((sum: number, count: number) => sum + count, 0);
          set({
            unreadCount: totalUnread,
            lastFetchTime: now,
            isLoading: false,
          });
        }
      }
    } catch (error) {
      console.error('获取未读通知数量失败', error);
      set({ isLoading: false });
    }
  },

  setUnreadCount: (count: number) => {
    set({ unreadCount: count });
  },

  markAsRead: () => {
    set({ unreadCount: 0 });
  },
}));
