import { create } from 'zustand';
import { clientFetch } from '@/utils/clientFetch';
import { eventManager } from '@/lib/eventManager';
import Cookies from 'js-cookie';

// 用户元数据类型定义
export interface UserMetadata {
  id: string;
  name: string;
  status: 'normal' | 'disable';
  avatar?: string;
  introduction?: string;
  auth: 0 | 1 | 2; // 0-认证未开始, 1-完成, 2-认证中
  auth_type: 0 | 1 | 2; // 0-未认证, 1-个人, 2-企业
  org_name?: string;
  org_code?: string;
  real_name?: string;
  id_card?: string;
  level?: number;
  online_tester?: boolean;
  third_party_binds?: {
    phone?: boolean;
    siliconcloud: boolean;
    wechat: boolean;
    discord?: boolean;
    github?: boolean;
    google?: boolean;
    h5wechat?: boolean;
  };
  homepages?: Array<{
    social_icon: 'bilibili' | 'xiaohongshu' | 'douyin' | 'tiktok' | 'weibo' | 'other';
    social_url: string;
  }>;
  space_banner?: string;
  counter?: {
    api_called_count: number;
    model_used_count: number;
    liked_count: number;
    forked_count: number;
    workflow_downloaded_count: number;
    follower_count: number;
    following_count: number;
  };
  followed?: boolean;
}

// 钱包信息类型定义
export interface UserWallet {
  charge_balance: string;
  gift_balance: string;
  total_balance: string;
  charge_today_expired: boolean;
  gift_today_expired: boolean;
  total_balance_amount: string;
  charge_balance_amount: string;
  gift_balance_amount: string;
}

// 字典数据类型定义
export interface DictData {
  tags?: Array<{ id: string; label: string; position?: string; class?: string }>;
  [key: string]: any;
}

interface UserState {
  // 用户数据
  metadata: UserMetadata | null;
  wallet: UserWallet | null;
  dictData: DictData | null;

  // 加载状态
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;

  // 缓存控制
  lastMetadataFetchedTime: number | null;
  lastWalletFetchedTime: number | null;
  lastDictFetchedTime: number | null;

  // 请求去重控制
  pendingMetadataPromise: Promise<UserMetadata | null> | null;
  pendingWalletPromise: Promise<UserWallet | null> | null;
  pendingDictPromise: Promise<DictData | null> | null;

  // 方法
  fetchUserMetadata: (forceRefresh?: boolean) => Promise<UserMetadata | null>;
  fetchUserWallet: (forceRefresh?: boolean) => Promise<UserWallet | null>;
  fetchDictData: (forceRefresh?: boolean) => Promise<DictData | null>;
  clearUserData: () => void;
  updateUserMetadata: (data: Partial<UserMetadata>) => Promise<boolean>;
}

// 缓存过期时间
const CACHE_EXPIRY_TIME = 2 * 60 * 60 * 1000; // 2小时
const DICT_CACHE_EXPIRY_TIME = 24 * 60 * 60 * 1000; // 24小时

export const useUserStore = create<UserState>((set, get) => ({
  metadata: null,
  wallet: null,
  dictData: null,
  isLoading: false,
  isError: false,
  errorMessage: '',
  lastMetadataFetchedTime: null,
  lastWalletFetchedTime: null,
  lastDictFetchedTime: null,
  pendingMetadataPromise: null,
  pendingWalletPromise: null,
  pendingDictPromise: null,

  fetchUserMetadata: async (forceRefresh = false) => {
    const { metadata, lastMetadataFetchedTime, pendingMetadataPromise } = get();
    const now = Date.now();

    // 如果有缓存并且缓存未过期，且不强制刷新，则使用缓存
    if (
      !forceRefresh &&
      metadata &&
      lastMetadataFetchedTime &&
      now - lastMetadataFetchedTime < CACHE_EXPIRY_TIME
    ) {
      return metadata;
    }

    // 如果有正在进行的请求，返回同一个 Promise（请求去重）
    if (!forceRefresh && pendingMetadataPromise) {
      return pendingMetadataPromise;
    }

    // 创建新的请求 Promise
    const promise = (async () => {
      try {
        // 设置加载状态
        set({ isLoading: true, isError: false, errorMessage: '' });

        const metadataResponse = await clientFetch('/x/v1/user/metadata');

        if (metadataResponse && metadataResponse.data) {
          let userData = metadataResponse.data;
          const userId = userData.id;

          // 获取更详细的个人空间数据
          try {
            const detailResponse = await clientFetch(`/x/v1/userspace/${userId}/detail`);
            if (detailResponse && (detailResponse.success || detailResponse.code === 20000)) {
              const dMetadata = detailResponse.data.metadata || {};

              // 后端 omitempty 可能不返回 auth / auth_type，显式重置为 0 避免无法覆盖旧数据
              if (dMetadata.auth === undefined) dMetadata.auth = 0;
              if (dMetadata.auth_type === undefined) dMetadata.auth_type = 0;

              userData = {
                ...userData,
                ...dMetadata,
                ...detailResponse.data.metadata,
                counter: detailResponse.data.counter,
                followed: detailResponse.data.followed,
              };
            }
          } catch (error) {
            console.error('获取个人空间详情失败:', error);
          }

          if (userData.online_tester) {
            Cookies.set('abtest', 'bza-849c108f-3d91-4600-ae04-65e6d0bc1345', {
              domain: '.bizyair.cn',
            });
          } else {
            Cookies.remove('abtest', { domain: '.bizyair.cn' });
          }

          // 更新状态
          set({
            metadata: userData,
            isLoading: false,
            lastMetadataFetchedTime: now,
            pendingMetadataPromise: null,
          });

          return userData;
        } else {
          set({
            isLoading: false,
            isError: true,
            errorMessage: (metadataResponse && metadataResponse.error) || '获取用户信息失败',
            pendingMetadataPromise: null,
          });
          return null;
        }
      } catch (error) {
        set({
          isLoading: false,
          isError: true,
          errorMessage: error instanceof Error ? error.message : '获取用户信息失败',
          pendingMetadataPromise: null,
        });
        return null;
      }
    })();

    // 保存 Promise 引用，用于请求去重
    set({ pendingMetadataPromise: promise });

    return promise;
  },

  fetchUserWallet: async (forceRefresh = false) => {
    const { wallet, lastWalletFetchedTime, pendingWalletPromise } = get();
    const now = Date.now();

    // 如果有缓存并且缓存未过期，且不强制刷新，则使用缓存
    if (
      !forceRefresh &&
      wallet &&
      lastWalletFetchedTime &&
      now - lastWalletFetchedTime < CACHE_EXPIRY_TIME
    ) {
      return wallet;
    }

    // 如果有正在进行的请求，返回同一个 Promise（请求去重）
    if (!forceRefresh && pendingWalletPromise) {
      return pendingWalletPromise;
    }

    // 创建新的请求 Promise
    const promise = (async () => {
      try {
        // 设置加载状态
        set({ isLoading: true, isError: false, errorMessage: '' });

        const walletResponse = await clientFetch('/y/v1/wallet');

        if (walletResponse.data) {
          const walletData = walletResponse.data;

          // 更新状态
          set({
            wallet: walletData,
            isLoading: false,
            lastWalletFetchedTime: now,
            pendingWalletPromise: null,
          });

          return walletData;
        } else {
          set({
            isLoading: false,
            isError: true,
            errorMessage: walletResponse.error || '获取钱包信息失败',
            pendingWalletPromise: null,
          });
          return null;
        }
      } catch (error) {
        set({
          isLoading: false,
          isError: true,
          errorMessage: error instanceof Error ? error.message : '获取钱包信息失败',
          pendingWalletPromise: null,
        });
        return null;
      }
    })();

    // 保存 Promise 引用，用于请求去重
    set({ pendingWalletPromise: promise });

    return promise;
  },

  fetchDictData: async (forceRefresh = false) => {
    const { dictData, lastDictFetchedTime, pendingDictPromise } = get();
    const now = Date.now();

    // 如果有缓存并且缓存未过期，且不强制刷新，则使用缓存
    if (
      !forceRefresh &&
      dictData &&
      lastDictFetchedTime &&
      now - lastDictFetchedTime < DICT_CACHE_EXPIRY_TIME
    ) {
      return dictData;
    }

    // 如果有正在进行的请求，返回同一个 Promise（请求去重）
    if (!forceRefresh && pendingDictPromise) {
      return pendingDictPromise;
    }

    // 创建新的请求 Promise
    const promise = (async () => {
      try {
        const dictResponse = await clientFetch('/x/v1/dict');

        if (dictResponse && dictResponse.data) {
          const dictData = dictResponse.data;

          // 更新状态
          set({
            dictData,
            lastDictFetchedTime: now,
            pendingDictPromise: null,
          });

          return dictData;
        } else {
          console.error('获取字典数据失败:', dictResponse?.error || '未知错误');
          set({ pendingDictPromise: null });
          return null;
        }
      } catch (error) {
        console.error('获取字典数据失败:', error);
        set({ pendingDictPromise: null });
        return null;
      }
    })();

    // 保存 Promise 引用，用于请求去重
    set({ pendingDictPromise: promise });

    return promise;
  },

  clearUserData: () => {
    set({
      metadata: null,
      wallet: null,
      dictData: null,
      lastMetadataFetchedTime: null,
      lastWalletFetchedTime: null,
      lastDictFetchedTime: null,
      pendingMetadataPromise: null,
      pendingWalletPromise: null,
      pendingDictPromise: null,
      isError: false,
      errorMessage: '',
    });
  },

  updateUserMetadata: async data => {
    set({ isLoading: true, isError: false, errorMessage: '' });

    const response = await clientFetch('/x/v1/userspace/update_user', {
      method: 'PUT',
      body: data,
    });

    if (response && (response.code === 20000 || response.code === 200)) {
      // 更新成功后，重新获取最新的用户数据
      await get().fetchUserMetadata(true);

      // 触发用户更新事件，通知其他组件
      eventManager.emit('user:update', { skipWalletDialog: true, reason: 'profile' });

      set({ isLoading: false });
      return true;
    } else {
      set({
        isLoading: false,
        isError: true,
        errorMessage: (response && response.error) || '更新用户信息失败',
      });
      return false;
    }
  },
}));

// 监听登出事件，清除用户数据
eventManager.on('user:logout', () => {
  useUserStore.getState().clearUserData();
});
