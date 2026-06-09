'use client';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import logo from '@/assets/images/logo.png';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useUserStore } from '@/store/userStore';
import TopRightBanner from '../../banner/TopRightBanner';
import { useBannerStore, BannerService } from '@/services/bannerService';

import Cookies from 'js-cookie';
import LoginPopupBanner from '@/components/banner/LoginPopupBanner';
import iconGift from '@/assets/images/icon-gift.svg';
import kaquan from '@/assets/images/coupon/kaquan.svg';
import headerVipLogo from '@/assets/images/coupon/headerVipLogo.svg';

import UserInfoDialog from './userInfo';
import { NotificationIcon } from './notification';
import Link from 'next/link';
import HomeLogin from './homeLogin';
import BindPhoneDialog from './homeLogin/BindPhoneDialog';
import { useUiStore } from '@/store/uiStore';
import VTooltip from '@/components/pc/models/vTooltip';
import { DynamicIcon } from './dynamic';

interface HomeHeadProps {
  isMini?: boolean;
}

export default function HomeHead({ isMini = false }: HomeHeadProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, setAuthenticated } = useAuthStore();
  const { fetchUserMetadata, metadata, fetchUserWallet } = useUserStore();
  const {
    topRightBanners,
    fetchBanners,
    popupBanners,
    hasShownPopup,
    markPopupShown,
    isPopupExpired,
  } = useBannerStore();
  const { openLoginDialog, openBindPhoneDialog } = useUiStore();
  const isHoverFetchingRef = useRef(false);
  const [hydrated, setHydrated] = useState(false);

  const handleAvatarEnter = () => {
    if (isHoverFetchingRef.current) return;
    isHoverFetchingRef.current = true;
    Promise.all([fetchUserMetadata(true), fetchUserWallet(true)])
      .catch(() => void 0)
      .finally(() => {
        isHoverFetchingRef.current = false;
      });
  };

  const getUserData = async () => {
    await fetchUserMetadata(false);
    await fetchUserWallet(false);
  };

  useEffect(() => {
    const authToken = Cookies.get('auth_token');
    setAuthenticated(!!authToken);

    if (window.clarity && window.clarity.event) {
      window.clarity.event('page_load', { page: pathname });
    }

    if (authToken) {
      getUserData();
    }

    // 获取banner数据
    fetchBanners();
  }, [pathname, setAuthenticated]);
  const open = useUiStore(state => state.loginDialogOpen);
  useEffect(() => {
    if (open) setAuthenticated(false);
  }, [open]);
  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (
      hydrated &&
      isAuthenticated &&
      metadata &&
      metadata.third_party_binds &&
      metadata.third_party_binds.phone === false
    ) {
      openBindPhoneDialog();
    }
  }, [hydrated, isAuthenticated, metadata, openBindPhoneDialog]);

  // 检查 URL 参数，如果需要打开登录框则打开
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);
    const openLogin = searchParams.get('openLogin');
    if (openLogin === 'true') {
      // 打开登录框
      openLoginDialog();
      // 清除 URL 参数，避免刷新后再次打开
      searchParams.delete('openLogin');
      const newUrl = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;
      router.replace(newUrl);
    }
  }, [pathname, openLoginDialog, router]);

  const shouldShowPopup = BannerService.shouldShowPopup(
    isAuthenticated,
    hasShownPopup,
    popupBanners,
    isPopupExpired()
  );

  const handlePopupClose = () => {
    markPopupShown();
  };

  return (
    <>
      <BindPhoneDialog />
      {hydrated && shouldShowPopup && (
        <LoginPopupBanner banners={popupBanners} onClose={handlePopupClose} />
      )}
      <div
        className={cn(
          'z-[100] h-16 flex justify-end items-center',
          isMini ? 'w-auto h-auto relative' : 'bg-slate-950/90 px-6 w-full mx-auto'
        )}
      >
        {!isMini && (
          <h1 className="fixed top-2 left-10">
            <Link href="/">
              <Image aria-hidden src={logo} alt="" width={142} height={42} />
            </Link>
          </h1>
        )}
        <div className={cn('flex items-center pl-2', isMini ? 'gap-4' : 'gap-6')}>
          {!isMini && (
            <div className="w-[120px] h-16 relative">
              <TopRightBanner banners={topRightBanners} className="banner-responsive" />
            </div>
          )}
          <div className="flex items-center gap-4">
            {/* 开通会员按钮 */}
            {hydrated && isAuthenticated ? (
              metadata?.level && (metadata.level === 10 || metadata.level === 20) ? (
                <VTooltip content="续费会员" side="bottom">
                  <Link
                    href="/pc/user/topup?tab=user_level"
                    target="_blank"
                    className="flex items-center gap-2 transition-colors"
                  >
                    <div className="w-5 h-5 relative">
                      <Image src={headerVipLogo} alt="VIP" width={20} height={20} />
                    </div>
                  </Link>
                </VTooltip>
              ) : (
                <Link
                  href="/pc/user/topup?tab=user_level"
                  target="_blank"
                  className="flex items-center gap-2 transition-colors px-4 py-2 rounded-full border border-[#6e29f6] hover:bg-[#6e29f6]/10"
                >
                  <div className="w-5 h-5 relative">
                    <Image src={headerVipLogo} alt="VIP" width={20} height={20} />
                  </div>
                  <span className=" text-sm text-slate-300 font-medium whitespace-nowrap">
                    开通会员
                  </span>
                </Link>
              )
            ) : null}
            {hydrated && isAuthenticated && (
              <>
                <VTooltip content="兑换码" side="bottom">
                  <Link href="/gift" target="_blank">
                    <Image src={iconGift} alt="兑换码" width={20} height={20} />
                  </Link>
                </VTooltip>
                <VTooltip content="领券中心" side="bottom">
                  <Link
                    href="/pc/claim-coupons"
                    target="_blank"
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    <Image src={kaquan} alt="领券中心" width={20} height={20} />
                  </Link>
                </VTooltip>
              </>
            )}
            {hydrated && isAuthenticated && (
              <div className="flex items-center gap-4">
                <DynamicIcon className="text-slate-300 hover:text-white" />
                <NotificationIcon className="text-slate-300 hover:text-white" />
              </div>
            )}
          </div>
          {isAuthenticated ? (
            <div
              className="relative group"
              onMouseEnter={handleAvatarEnter}
              onPointerEnter={handleAvatarEnter}
            >
              {metadata?.avatar ? (
                <div className="cursor-pointer rounded-full w-8 h-8 overflow-hidden">
                  <img
                    className="object-cover w-full h-full"
                    src={metadata.avatar}
                    alt="用户头像"
                  />
                </div>
              ) : (
                <div className="cursor-pointer rounded-full w-8 h-8 overflow-hidden">
                  <img
                    className="object-cover w-full h-full"
                    src="https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp"
                    alt="默认头像"
                  />
                </div>
              )}
              <div className="absolute right-0 top-full mt-2 z-[110] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <UserInfoDialog triggerElement={null} />
              </div>
            </div>
          ) : (
            <HomeLogin />
          )}
        </div>
      </div>
    </>
  );
}
