import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { clientFetch } from '@/utils/clientFetch';
import { BannerState, Banner } from '@/types/banner';

// Banner状态管理
interface BannerStore extends BannerState {
  fetchBanners: () => Promise<void>;
  markPopupShown: () => void;
  resetPopupShown: () => void;
  clearError: () => void;
  isPopupExpired: () => boolean;
  popupShownTimestamp: number | null;
}

// 创建Banner Store
export const useBannerStore = create<BannerStore>()(
  persist(
    (set, get) => ({
      popupBanners: [],
      topRightBanners: [],
      homeTopBanners: [],
      hasShownPopup: false,
      isLoading: false,
      error: null,
      popupShownTimestamp: null,

      // 获取banner数据
      fetchBanners: async () => {
        set({ isLoading: true, error: null });

        try {
          // 分别请求两种类型的banner
          const [homepageResponse, popupResponse, hometopResponse] = await Promise.all([
            clientFetch('/x/v1/banner_display', {
              method: 'GET',
              param: {
                display_area: 'HEADER',
              },
            }),
            clientFetch('/x/v1/banner_display', {
              method: 'GET',
              param: {
                display_area: 'AFTER_LOGIN_POP',
              },
            }),
            //首页中间
            clientFetch('/x/v1/banner_display', {
              method: 'GET',
              param: {
                display_area: 'HOME_TOP',
              },
            }),
          ]);

          // 合并两种类型的banner数据
          const homepageBanners = homepageResponse?.data?.list || [];
          const popupBanners = popupResponse?.data?.list || [];
          const homeTopBanners = hometopResponse?.data?.list || [];
          // 展开所有banner项目
          const allHomepageBanners = homepageBanners.flatMap(
            (item: any) =>
              item.banners?.map((banner: any) => ({
                ...banner,
                display_area: item.display_area,
                interval: item.interval,
              })) || []
          );

          const allPopupBanners = popupBanners.flatMap(
            (item: any) =>
              item.banners?.map((banner: any) => ({
                ...banner,
                display_area: item.display_area,
                interval: item.interval,
              })) || []
          );
          const allHomeTopBanners = homeTopBanners.flatMap(
            (item: any) =>
              item.banners?.map((banner: any) => ({
                ...banner,
                display_area: item.display_area,
                interval: item.interval,
              })) || []
          );

          if (
            allHomepageBanners.length > 0 ||
            allPopupBanners.length > 0 ||
            allHomeTopBanners.length > 0
          ) {
            // 直接使用处理后的数据
            const topRightBanners = allHomepageBanners;
            const popupBannersData = allPopupBanners;
            const homeTopBanners = allHomeTopBanners;
            set({
              popupBanners: popupBannersData,
              topRightBanners,
              homeTopBanners,
              isLoading: false,
            });
          } else {
            set({
              error: 'Failed to fetch banners',
              isLoading: false,
            });
          }
        } catch {
          set({
            error: 'Network error while fetching banners',
            isLoading: false,
          });
        }
      },

      // 标记弹框已显示
      markPopupShown: () => {
        const now = Date.now();
        set({ hasShownPopup: true, popupShownTimestamp: now });
      },

      // 重置弹框显示状态（用于测试或重新登录）
      resetPopupShown: () => {
        set({ hasShownPopup: false, popupShownTimestamp: null });
      },

      // 检查弹框是否已过期（24小时）
      isPopupExpired: (): boolean => {
        const { popupShownTimestamp } = get();

        if (!popupShownTimestamp) return false; // 没有时间戳说明从未显示过，不算过期

        const now = Date.now();
        const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000; // 24小时毫秒数

        return now - popupShownTimestamp > TWENTY_FOUR_HOURS;
      },

      // 清除错误
      clearError: () => set({ error: null }),
    }),
    {
      name: 'banner-storage',
      // 持久化弹框显示状态和时间戳
      partialize: state => ({
        hasShownPopup: state.hasShownPopup,
        popupShownTimestamp: state.popupShownTimestamp,
      }),
    }
  )
);

// Banner工具函数
export class BannerService {
  // 处理banner点击跳转
  static handleBannerClick(banner: Banner) {
    if (!banner.jump_url || banner.jump_type === 0) {
      return;
    }

    if (banner.jump_type === 1) {
      // 内部跳转
      window.location.href = banner.jump_url;
    } else if (banner.jump_type === 2) {
      // 外部跳转
      window.open(banner.jump_url, '_blank');
    }
  }

  // 检查是否应该显示弹框
  static shouldShowPopup(
    isAuthenticated: boolean,
    hasShownPopup: boolean,
    popupBanners: Banner[],
    isExpired: boolean = true
  ): boolean {
    return isAuthenticated && (!hasShownPopup || isExpired) && popupBanners.length > 0;
  }

  // 检查是否应该显示右上角banner
  static shouldShowTopRight(topRightBanners: Banner[]): boolean {
    return topRightBanners.length > 0;
  }

  // 获取轮播间隔时间
  static getCarouselInterval(banners: Banner[]): number {
    if (banners.length <= 1) return 0;
    const intervalInSeconds = banners[0]?.interval || 0;
    return intervalInSeconds * 1000; // 转换为毫秒
  }
}
