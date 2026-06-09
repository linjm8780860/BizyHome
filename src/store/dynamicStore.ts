import { create } from 'zustand';
import { fetchDynamicUnreadCount } from '@/services/dynamicService';

interface DynamicState {
  unreadCount: number;
  lastFetchTime: number;
  isLoading: boolean;
  fetchUnreadCount: (force?: boolean) => Promise<void>;
  setUnreadCount: (count: number) => void;
  clearUnread: () => void;
}

const CACHE_DURATION = 30 * 1000;

export const useDynamicStore = create<DynamicState>((set, get) => ({
  unreadCount: 0,
  lastFetchTime: 0,
  isLoading: false,

  fetchUnreadCount: async (force = false) => {
    const { lastFetchTime, isLoading } = get();
    const now = Date.now();

    if (!force && (isLoading || now - lastFetchTime < CACHE_DURATION)) {
      return;
    }

    try {
      set({ isLoading: true });
      const data = await fetchDynamicUnreadCount();
      if (data && data.types && data.counts) {
        const typeIndex = data.types.indexOf('USER_DYNAMIC');
        const count = typeIndex !== -1 ? data.counts[typeIndex] : 0;
        set({
          unreadCount: Number(count),
          lastFetchTime: now,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch dynamic unread count failed:', error);
      set({ isLoading: false });
    }
  },

  setUnreadCount: (count: number) => {
    set({ unreadCount: count });
  },

  clearUnread: () => {
    set({ unreadCount: 0 });
    // 如果有服务器端的 mark_read 接口，应该在这里调用
  },
}));
