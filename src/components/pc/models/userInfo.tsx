'use client';
import Cookies from 'js-cookie';
import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/authStore';
import { useUserStore } from '@/store/userStore';
import { useUiStore } from '@/store/uiStore';
import { eventManager } from '@/lib/eventManager';
import Image from 'next/image';
import headerVipLogo from '@/assets/images/coupon/headerVipLogo.svg';
import { vConfirm } from '@/components/vConfirm';
import { cn, getProcessedImageUrl } from '@/utils/utils';
import { clientFetch } from '@/utils/clientFetch';
import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useRealNameGate } from '@/hooks/useRealNameGate';

// 导入独立组件
import ProfileButtons, { ModalContentType } from './userProfileModals/ProfileButtons';
import WalletModal from './userProfileModals/WalletModal';
import UpdateInfoModal from './userProfileModals/UpdateInfoModal';
import ThirdPartyAuthModal from './userProfileModals/ThirdPartyAuthModal';

const formatMembershipExpiry = (timeStr: string) => {
  if (!timeStr) return '';
  return timeStr.split(' ')[0] || timeStr;
};

interface UserInfoDialogProps {
  triggerElement?: React.ReactNode;
  isDrawer?: boolean;
  open?: boolean;
  onClose?: () => void;
}

const UserInfoDialog = ({
  triggerElement,
  isDrawer = false,
  open = false,
  onClose,
}: UserInfoDialogProps) => {
  const { toast } = useToast();
  const { setAuthenticated } = useAuthStore();
  const {
    wallet: userWallet,
    isLoading: loading,
    fetchUserMetadata,
    fetchUserWallet,
  } = useUserStore();
  const { metadata: userMetadata, isUnauthed } = useRealNameGate();
  const { thirdPartyAuthDialogOpen, openThirdPartyAuthDialog, closeThirdPartyAuthDialog } =
    useUiStore();

  // 子模态框状态
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletDefaultTab, setWalletDefaultTab] = useState<'all' | '1' | '2'>('all');
  const [updateInfoOpen, setUpdateInfoOpen] = useState(false);
  // 复制按钮防抖
  const [copyDisabled, setCopyDisabled] = useState(false);

  // 抽屉侧滑展示逻辑
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isDrawer) {
      if (open) {
        setMounted(true);
        const timer = setTimeout(() => setVisible(true), 10);
        return () => clearTimeout(timer);
      } else {
        setVisible(false);
        const timer = setTimeout(() => setMounted(false), 300);
        return () => clearTimeout(timer);
      }
    }
  }, [open, isDrawer]);

  // 预加载用户数据，优先使用缓存，减少重复请求
  const preloadUserData = useCallback(async () => {
    try {
      await fetchUserMetadata(false);
      await fetchUserWallet(false);
    } catch (error) {
      console.error('获取用户数据失败:', error);
      setAuthenticated(false);
    }
  }, [fetchUserMetadata, fetchUserWallet, setAuthenticated]);

  // 用户主动操作后的刷新，强制拉取最新数据
  const refreshUserData = useCallback(async () => {
    try {
      await fetchUserMetadata(true);
      await fetchUserWallet(true);
    } catch (error) {
      console.error('刷新用户数据失败:', error);
      setAuthenticated(false);
    }
  }, [fetchUserMetadata, fetchUserWallet, setAuthenticated]);

  // 组件加载时预加载用户数据
  useEffect(() => {
    // 如果当前有认证token，则预加载用户数据
    const authToken = Cookies.get('auth_token');
    if (authToken) {
      // 立即加载数据
      preloadUserData();
    }
  }, [preloadUserData]);

  // 监听用户更新事件，支付成功后自动弹出BZ币弹框
  useEffect(() => {
    const handleUserUpdate = (data?: any) => {
      // 关闭其他所有子弹框
      closeThirdPartyAuthDialog();

      // 资料更新场景已在 updateUserMetadata 内部刷新 metadata，这里不再重复拉取
      if (data?.reason === 'profile') {
        return;
      }

      // 重新加载用户数据
      refreshUserData();
      // 在未指定跳过时打开钱包弹框
      if (!data?.skipWalletDialog) {
        setWalletOpen(true);
      }
    };

    eventManager.on('user:update', handleUserUpdate);

    return () => {
      eventManager.off('user:update', handleUserUpdate);
    };
  }, [refreshUserData, closeThirdPartyAuthDialog]);

  const copyUserId = async () => {
    if (userMetadata?.id && !copyDisabled) {
      setCopyDisabled(true);
      await navigator.clipboard.writeText(userMetadata.id);
      toast({
        title: '复制成功',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 1000,
      });
      setTimeout(() => {
        setCopyDisabled(false);
      }, 1000);
    }
  };
  const logout = async () => {
    await clientFetch('/x/v1/auth/destroy_token', {
      method: 'POST',
    });
    if (location.host.search('bizyair') != -1) {
      Cookies.remove('auth_token', {
        domain: '.bizyair.cn',
      });
      Cookies.remove('auth_token');
    } else {
      Cookies.remove('auth_token');
    }
    setAuthenticated(false);
    // toast({
    //   title: '登出成功',
    //   description: '您已成功退出账号',
    //   className: 'bg-[#6D28D9]',
    // });
    // window.location.reload();
    eventManager.emit('user:logout');
    window.location.href = '/';
  };

  const handleLogout = async () => {
    const confirmed = await vConfirm('确定要退出登录吗？', {
      confirmText: '确定',
      cancelText: '取消',
      className: 'z-[9999]',
      overlayClassName: 'z-[9998]',
    });
    if (confirmed) {
      logout();
    }
  };

  const handleButtonClick = (content: ModalContentType) => {
    switch (content) {
      case 'wallet':
        setWalletOpen(true);
        break;
      case 'topupHistory':
        window.open('/user/orders', '_blank');
        break;
      case 'billHistory':
        window.open('/user/bills', '_blank');
        break;
      case 'couponCenter':
        window.open('/pc/coupon-center', '_blank');
        break;
      case 'apiKey':
        window.open('/user/api-key', '_blank');
        break;
      case 'topup':
        window.open('/pc/user/topup?tab=coins', '_blank');
        break;
      case 'thirdPartyAuth':
        openThirdPartyAuthDialog();
        break;
      case 'exclusiveInstance':
        window.open('/user/instances', '_blank');
        break;
      case 'authentication':
        window.open('/pc/account/authentication', '_blank');
        break;
      case 'invoice':
        window.open('/pc/invoice', '_blank');
        break;
      case 'claimCoupons':
        window.open('/pc/claim-coupons', '_blank');
        break;
      case 'giftCode':
        window.open('/gift', '_blank');
        break;
      case 'logout':
        handleLogout();
        break;
    }
  };

  const handleVerifiedAction = (e: React.MouseEvent<Element>, action: () => void) => {
    e.stopPropagation();
    if (isUnauthed) {
      return;
    }
    action();
  };

  // 格式化会员到期时间 // 保持单 return 结构
  let mainElement = null;

  if (isDrawer) {
    mainElement = mounted ? (
      <div className="fixed inset-0 z-[998] flex justify-end">
        {/* 遮罩 */}
        <div
          className={`fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
            visible ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onClose}
        />
        {/* 抽屉面板 */}
        <div
          className={`fixed top-0 right-0 h-screen w-[398px] bg-[#0f172a] border-l border-slate-800 shadow-2xl z-[999] flex flex-col transition-transform duration-300 transform ${
            visible ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* 关闭按钮及头部 */}
          <div className="flex justify-end p-4">
            <button
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          {/* 抽屉内容容器：溢出滚动 */}
          <div className="flex-1 overflow-y-auto pb-6 scrollbar-custom">{renderContent()}</div>
        </div>
      </div>
    ) : null;
  } else if (triggerElement) {
    mainElement = (
      <div className="relative group/trigger">
        {/* 触发元素 */}
        {triggerElement}

        {/* 悬浮弹出层 */}
        <div className="absolute right-0 top-full mt-2 z-50 opacity-0 invisible group-hover/trigger:opacity-100 group-hover/trigger:visible transition-all duration-200">
          <div className="w-[360px] max-h-[calc(100vh-90px)] overflow-y-auto scrollbar-custom bg-[#0f172a] border border-slate-800 shadow-lg rounded-xl">
            {/* 内容 */}
            {renderContent()}
          </div>
        </div>
      </div>
    );
  } else {
    mainElement = (
      <div className="w-[360px] max-h-[calc(100vh-40px)] overflow-y-auto scrollbar-custom bg-[#0f172a] border border-slate-800 shadow-lg rounded-xl">
        {/* 内容 */}
        {renderContent()}
      </div>
    );
  }

  return (
    <>
      {mainElement}

      {/* 子模态框 */}
      <Dialog open={walletOpen} onOpenChange={setWalletOpen}>
        <DialogContent
          className="w-[520px] bg-[#020617] p-0 overflow-hidden z-[2000]"
          overlayClassName="z-[1999]"
        >
          <DialogHeader>
            <DialogTitle className="sr-only">我的 BZ 币</DialogTitle>
          </DialogHeader>
          <WalletModal
            expiringGoldAmount={userWallet?.charge_balance_amount || 0}
            expiringSilverAmount={userWallet?.gift_balance_amount || 0}
            defaultTab={walletDefaultTab}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={thirdPartyAuthDialogOpen}
        onOpenChange={open => {
          if (!open) closeThirdPartyAuthDialog();
        }}
      >
        <DialogContent
          className="w-[720px] max-w-[720px] bg-[#0a0e1c] p-0 overflow-hidden z-[2000]"
          overlayClassName="z-[1999]"
        >
          <DialogHeader>
            <DialogTitle className="sr-only">三方账号</DialogTitle>
          </DialogHeader>
          <ThirdPartyAuthModal onBack={closeThirdPartyAuthDialog} onSuccess={refreshUserData} />
        </DialogContent>
      </Dialog>

      {/* 更新信息模态框 */}
      <UpdateInfoModal
        open={updateInfoOpen}
        onOpenChange={setUpdateInfoOpen}
        userMetadata={userMetadata || { id: '', name: '', introduction: '' }}
        onSuccess={() => {}}
        overlayClassName="z-[1999]"
      />
    </>
  );

  // 提取内容渲染逻辑为单独函数
  function renderContent() {
    const shouldShowLoading = loading && (!userMetadata || !userWallet);
    let element = null;

    if (shouldShowLoading) {
      element = (
        <div className="flex justify-center items-center h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
        </div>
      );
    } else {
      const isVip = userMetadata?.level && (userMetadata.level === 10 || userMetadata.level === 20);
      const expireAt =
        isVip && userMetadata?.level
          ? (userMetadata as any)?.sub_expire_at?.[userMetadata.level.toString()]
          : null;
      const showActiveVip = isVip && expireAt;

      element = (
        <>
          {/* 用户基础信息区域 */}
          <div
            className="flex gap-3 items-center w-full px-6 pt-6 pb-2 cursor-pointer"
            onClick={() => setUpdateInfoOpen(true)}
          >
            <div className="relative shrink-0 w-12 h-12">
              <img
                className="w-12 h-12 rounded-full object-cover border border-slate-800"
                src={getProcessedImageUrl(
                  userMetadata?.avatar ||
                    'https://storage.bizyair.cn/img/20250309/16Jt4mOF7VFsG30OHYKVK4SHe8rRISl3.webp',
                  'avatar'
                )}
                alt="User Avatar"
              />
              {isVip && (
                <div className="absolute bottom-[-2px] right-[-2px] z-20">
                  <Image src={headerVipLogo} width={14} height={14} alt="VIP" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center">
                <span className="text-base font-normal text-slate-100 truncate max-w-[170px]">
                  {userMetadata?.name || '用户名'}
                </span>
                {userMetadata?.level && (userMetadata.level === 10 || userMetadata.level === 20) ? (
                  <div className="flex items-center bg-slate-400/20 px-1.5 py-0.5 rounded ml-2 shrink-0">
                    <Image src={headerVipLogo} width={12} height={12} className="mr-1" alt="VIP" />
                    <span className="text-[10px] text-[#FCB000] font-medium leading-none">
                      {(userMetadata as any).user_level_str || '基础版会员'}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center bg-slate-400/20 px-1.5 py-0.5 rounded ml-2 shrink-0">
                    <span className="text-[10px] text-slate-400 font-medium leading-none">
                      免费版
                    </span>
                  </div>
                )}
              </div>
              <div
                className="flex items-center text-xs text-slate-400 font-semibold gap-1 mt-1 group/id cursor-pointer select-none"
                onClick={e => {
                  e.stopPropagation();
                  copyUserId();
                }}
                onDoubleClick={e => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
              >
                <span className="group-hover/id:text-violet-400 transition-colors">
                  ID: {userMetadata?.id || '未知ID'}
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  className={`transition-colors duration-300 ml-1 ${
                    copyDisabled
                      ? 'opacity-50 cursor-not-allowed text-slate-500'
                      : 'text-slate-500 group-hover/id:text-violet-400'
                  }`}
                >
                  <g
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  >
                    <path d="M7 9.667A2.667 2.667 0 0 1 9.667 7h8.666A2.667 2.667 0 0 1 21 9.667v8.666A2.667 2.667 0 0 1 18.333 21H9.667A2.667 2.667 0 0 1 7 18.333z" />
                    <path d="M4.012 16.737A2 2 0 0 1 3 15V5c0-1.1.9-2 2-2h10c.75 0 1.158.385 1.5 1" />
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* 会员专属卡片 */}
          <div
            className={`mx-6 mt-4 p-4 h-[56px] rounded-lg border flex items-center justify-between transition-all duration-300 ${
              showActiveVip
                ? 'border-[#d8ac6c]/20 bg-gradient-to-r from-[#d8ac6c]/10 to-[#fd9400]/10'
                : 'border-[#334155] bg-transparent'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-medium ${
                  showActiveVip ? 'text-[#fdf3d7]' : 'text-slate-300'
                }`}
              >
                {showActiveVip
                  ? (userMetadata as any).user_level_str ||
                    (userMetadata?.level === 20 ? '专业版会员' : '基础版会员')
                  : '未开通会员'}
              </span>
              {showActiveVip && (
                <span className="text-[10px] text-slate-300">
                  有效期至
                  {formatMembershipExpiry(expireAt)}
                </span>
              )}
            </div>
            <button
              className={`w-[88px] h-[32px] rounded-full font-inter font-bold text-sm leading-[24px] text-[#fdf3d7] bg-gradient-to-r from-[#d98f33] to-[#d8ac6c] transition-all duration-300 shrink-0 flex items-center justify-center ${
                isUnauthed ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-95'
              }`}
              onClick={e => {
                handleVerifiedAction(e, () => {
                  const level = userMetadata?.level;
                  const url =
                    showActiveVip && level === 20 ? '/pc/user/topup?level=20' : '/pc/user/topup';
                  window.open(url, '_blank');
                });
              }}
              disabled={isUnauthed}
            >
              {showActiveVip ? '续费会员' : '开通会员'}
            </button>
          </div>

          {/* BZ币钱包卡片 (我的钱包改为点击币详情打开) */}
          <div
            className={`mx-6 mt-4 p-4 rounded-lg border flex flex-col relative h-[136px] overflow-visible transition-all duration-300 ${
              showActiveVip
                ? 'border-[#d8ac6c]/20 bg-gradient-to-r from-[#d8ac6c]/10 to-[#fd9400]/10'
                : 'border-[#334155] bg-transparent'
            }`}
          >
            {/* 上层主余额 */}
            <div className="flex items-center justify-between h-[36px]">
              <div className="flex items-center gap-1.5">
                <img
                  className="w-6 h-6"
                  src="https://storage.bizyair.cn/img/20250310/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp"
                  alt="Coin Icon"
                />
                <span className="text-xl font-bold font-poppins text-slate-100">
                  {userWallet?.total_balance || 0}
                </span>
                {/* 币详情图标：点击触发钱包弹窗 */}
                <ChevronRight
                  size={20}
                  strokeWidth={2.2}
                  onClick={e => {
                    handleVerifiedAction(e, () => {
                      setWalletDefaultTab('all');
                      setWalletOpen(true);
                    });
                  }}
                  className={`text-[#f1f5f9] transition-opacity ml-1.5 shrink-0 ${
                    isUnauthed ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:opacity-85'
                  }`}
                />
              </div>

              {/* 充值金币 */}
              <button
                onClick={e => {
                  handleVerifiedAction(e, () => {
                    window.open('/pc/user/topup?tab=coins', '_blank');
                  });
                }}
                className={`w-[88px] h-[32px] rounded-full font-inter font-bold text-sm leading-[24px] text-[#fdf3d7] border border-[#d8ac6c]/40 bg-transparent transition-all duration-300 shrink-0 flex items-center justify-center ${
                  isUnauthed ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#d8ac6c]/10'
                }`}
                disabled={isUnauthed}
              >
                充值金币
              </button>
            </div>

            {/* 下层并排金银币卡片 */}
            <div className="flex gap-4 mt-6 relative overflow-visible">
              {/* 银币卡片 */}
              <div
                onClick={e => {
                  handleVerifiedAction(e, () => {
                    setWalletDefaultTab('1');
                    setWalletOpen(true);
                  });
                }}
                className={cn(
                  'relative flex-1 h-[48px] rounded-lg border px-3 transition-colors flex items-center gap-2 group/silver',
                  showActiveVip
                    ? 'bg-[#d8ac6c]/10 border-[#d8ac6c]/5'
                    : 'bg-slate-800/40 border-[#334155]',
                  isUnauthed
                    ? 'opacity-50 cursor-not-allowed'
                    : showActiveVip
                      ? 'cursor-pointer hover:bg-[#d8ac6c]/15'
                      : 'cursor-pointer hover:bg-slate-800/60'
                )}
              >
                <img
                  className="w-5 h-5"
                  src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
                  alt="Silver Coin"
                />
                <span className="text-xs font-semibold text-slate-100">
                  银币: {userWallet?.gift_balance || '0'}
                </span>

                {/* 浮标说明 */}
                <div className="absolute bottom-[52px] left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 text-[12px] text-slate-200 border border-slate-700 whitespace-nowrap shadow-lg opacity-0 group-hover/silver:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                  用于开源模型
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                </div>
              </div>

              {/* 金币卡片 */}
              <div
                onClick={e => {
                  handleVerifiedAction(e, () => {
                    setWalletDefaultTab('2');
                    setWalletOpen(true);
                  });
                }}
                className={cn(
                  'relative flex-1 h-[48px] rounded-lg border px-3 transition-colors flex items-center gap-2 group/gold',
                  showActiveVip
                    ? 'bg-[#d8ac6c]/10 border-[#d8ac6c]/5'
                    : 'bg-slate-800/40 border-[#334155]',
                  isUnauthed
                    ? 'opacity-50 cursor-not-allowed'
                    : showActiveVip
                      ? 'cursor-pointer hover:bg-[#d8ac6c]/15'
                      : 'cursor-pointer hover:bg-slate-800/60'
                )}
              >
                <img
                  className="w-5 h-5"
                  src="https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp"
                  alt="Gold Coin"
                />
                <span className="text-xs font-semibold text-slate-100">
                  金币: {userWallet?.charge_balance || '0'}
                </span>

                {/* 浮标说明 */}
                <div className="absolute bottom-[52px] left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 text-[12px] text-slate-200 border border-slate-700 whitespace-nowrap shadow-lg opacity-0 group-hover/gold:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                  可用于全平台所有模型
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                </div>
              </div>
            </div>
          </div>

          {/* 按钮操作列表 */}
          <div className="px-4 mt-3">
            <ProfileButtons onButtonClick={handleButtonClick} />
          </div>
        </>
      );
    }

    return element;
  }
};

export default UserInfoDialog;
