'use client';
import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { formatCoinAmount } from '@/lib/utils';
import {
  IconChevronLeft,
  IconCopy,
  IconCamera,
  IconWallet,
  IconHistory,
  IconFileInvoice,
  IconKey,
  IconEdit,
} from '@tabler/icons-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { eventManager } from '@/lib/eventManager';
import { useUserStore } from '@/store/userStore';

// interface UserMetadata {
//   id: string;
//   name: string;
//   status: 'normal' | 'disable';
//   avatar?: string;
//   introduction?: string;
//   auth: 0 | 1 | 2;
//   auth_type: 0 | 1;
//   level?: number;
// }

// interface UserWallet {
//   charge_balance: string;
//   gift_balance: string;
//   total_balance: string;
//   charge_today_expired: boolean;
//   gift_today_expired: boolean;
//   total_balance_amount: string;
//   charge_balance_amount: string;
//   gift_balance_amount: string;
// }

export default function UserPage() {
  const router = useRouter();
  const { toast } = useToast();
  // 使用userStore
  const {
    metadata: userMetadata,
    wallet: userWallet,
    // isLoading: storeLoading,
    fetchUserMetadata,
    fetchUserWallet,
  } = useUserStore();
  // 本地加载状态
  const [loading, setLoading] = useState(false);

  // 编辑相关状态
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editIntroduction, setEditIntroduction] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [updating, setUpdating] = useState(false);

  // 初始化编辑表单数据
  const initEditForm = () => {
    if (userMetadata) {
      setEditName(userMetadata.name || '');
      setEditIntroduction(userMetadata.introduction || '');
      setEditAvatar(userMetadata.avatar || '');
    }
  };

  // 加载用户数据
  const loadUserData = useCallback(async () => {
    setLoading(true);
    try {
      // 检查是否已登录
      const authToken = Cookies.get('auth_token');
      if (!authToken) {
        router.push('/');
        return;
      }

      // 使用userStore获取用户数据，当页面首次加载时强制刷新
      await fetchUserMetadata(true);
      await fetchUserWallet(true);
    } catch (error) {
      console.error('获取用户数据失败:', error);
      toast({
        title: '获取用户数据失败',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [router, toast, fetchUserMetadata, fetchUserWallet]);

  // 页面加载时获取数据
  useEffect(() => {
    loadUserData();

    // 监听用户数据更新事件
    eventManager.on('user:update', loadUserData);
    return () => {
      eventManager.off('user:update', loadUserData);
    };
  }, [loadUserData]);

  // 提交更新请求
  const handleUpdateInfo = async () => {
    if (!editName.trim()) {
      toast({
        title: '错误',
        description: '昵称不能为空',
        variant: 'destructive',
      });
      return;
    }

    setUpdating(true);
    try {
      await clientFetch('/x/v1/user/metadata', {
        method: 'PUT',
        body: {
          name: editName,
          introduction: editIntroduction,
          avatar: editAvatar,
        },
      });

      toast({
        title: '更新成功',
        description: '个人信息已更新',
      });
      setEditModalOpen(false);
      loadUserData();
    } catch (error) {
      toast({
        title: '更新失败',
        description: error instanceof Error ? error.message : '请稍后重试',
        variant: 'destructive',
      });
    } finally {
      setUpdating(false);
    }
  };

  // 选择头像
  const handleAvatarSelect = (avatarUrl: string) => {
    setEditAvatar(avatarUrl);
    setShowAvatarModal(false);
  };

  // 复制用户ID
  const copyUserId = async () => {
    if (userMetadata?.id) {
      await navigator.clipboard.writeText(userMetadata.id);
      toast({
        title: '复制成功',
        description: '用户ID已复制到剪贴板',
        duration: 1000,
        className: 'bg-green-500/60 text-white border-green-600',
      });
    }
  };

  // 登出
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
    router.push('/');
    // toast({
    //   title: '登出成功',
    //   description: '您已成功退出账号',
    //   className: 'bg-[#6D28D9]',
    // });
  };

  // 格式化余额
  const formatBalance = (balance: string) => {
    return formatCoinAmount(balance);
  };

  // 预设头像列表
  const avatarList = [
    'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp',
    'https://storage.bizyair.cn/web/YDP6ZVq41yj9HCn4oQklNps7gkYXmYtF.webp',
    'https://storage.bizyair.cn/web/am4o3LW21fiCtkHBn6sVcJQCabyXPRpP.webp',
    'https://storage.bizyair.cn/web/SoEIUUVIlRI4jmS0oJGksF2oYWTXiFRH.webp',
    'https://storage.bizyair.cn/web/neWI6jKICQYZmhGjrr4EEQ3ayyP9mTZr.webp',
    'https://storage.bizyair.cn/web/5YPQStbsKrGqkZzwGvkHXzGhy2XX5bcb.webp',
    'https://storage.bizyair.cn/web/yXPbljOblCjqRTWgbcHIhV6Qmtbo3Q3M.webp',
    'https://storage.bizyair.cn/web/6GjafFtlRKO0Tb7j4pQFSUHBsRinI8Fl.webp',
    'https://storage.bizyair.cn/web/qcVtbtFeBtk1bejEQ2lik4uUfvF6grKK.webp',
  ];

  return (
    <div className="bg-[#020617] min-h-screen text-white pb-16">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-[#020617] z-10 border-b border-gray-800">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <h1 className="ml-4 text-lg font-medium">用户中心</h1>
      </div>

      <div className="mt-16 px-4">
        {loading ? (
          <div className="flex justify-center items-center h-[300px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        ) : (
          <>
            {/* 用户信息卡片 */}
            <div className="bg-[#0f172a] rounded-xl p-4 mb-4 shadow-md relative">
              <button
                className="absolute right-3 top-8 p-1.5 rounded-full bg-slate-700/50"
                onClick={() => {
                  initEditForm();
                  setEditModalOpen(true);
                }}
              >
                <IconEdit size={20} />
              </button>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Image
                    width={64}
                    height={64}
                    className="w-16 h-16 rounded-full"
                    src={
                      userMetadata?.avatar ||
                      'https://storage.bizyair.cn/img/20250309/16Jt4mOF7VFsG30OHYKVK4SHe8rRISl3.webp'
                    }
                    alt="用户头像"
                    priority
                    unoptimized
                  />
                  {userMetadata?.level &&
                    (userMetadata.level === 10 || userMetadata.level === 20) && (
                      <svg
                        className="crown-icon absolute -bottom-2 left-1/2 transform -translate-x-1/2"
                        viewBox="0 0 1024 1024"
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        p-id="4359"
                        width="24"
                        height="24"
                      >
                        <path
                          d="M510.955102 831.738776c-23.510204 0-45.453061-9.926531-61.64898-27.167347L138.971429 468.114286c-28.734694-31.346939-29.779592-79.412245-1.567347-111.804082l117.55102-135.314286c15.673469-18.285714 38.661224-28.734694 63.216327-28.734694H705.306122c24.032653 0 47.020408 10.44898 62.693878 28.734694l118.073469 135.314286c28.212245 32.391837 27.689796 80.457143-1.567347 111.804082L572.081633 804.571429c-15.673469 17.240816-38.138776 27.167347-61.126531 27.167347z"
                          fill="#F2CB51"
                          p-id="4360"
                        ></path>
                        <path
                          d="M506.77551 642.612245c-5.22449 0-10.971429-2.089796-15.15102-6.269388l-203.755102-208.979592c-7.836735-8.359184-7.836735-21.420408 0.522449-29.779592 8.359184-7.836735 21.420408-7.836735 29.779592 0.522449l189.12653 193.828572 199.053061-194.351021c8.359184-7.836735 21.420408-7.836735 29.779592 0.522449 7.836735 8.359184 7.836735 21.420408-0.522449 29.779592l-214.204081 208.979592c-4.179592 3.657143-9.404082 5.746939-14.628572 5.746939z"
                          fill="#FFF7E1"
                          p-id="4361"
                        ></path>
                      </svg>
                    )}
                </div>
                <div className="flex-1">
                  <p className="text-lg font-semibold leading-6 truncate max-w-[200px] flex items-center">
                    {userMetadata?.name || '用户名'}
                    {userMetadata?.level &&
                      (userMetadata.level === 10 || userMetadata.level === 20) && (
                        <span className="ml-2 text-xs px-2 py-0.5 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-sm font-medium">
                          VIP
                        </span>
                      )}
                  </p>
                  <p className="text-sm mt-1 leading-[22px] text-[#94A3B8]">
                    {userMetadata?.introduction || 'BizyAir用户'}
                  </p>
                  <p className="text-xs mt-1 leading-[22px] text-[#94A3B8] flex items-center gap-1.5">
                    ID: <span className="truncate">{userMetadata?.id || '未知ID'}</span>
                    <IconCopy
                      size={16}
                      className="cursor-pointer text-gray-500"
                      onClick={copyUserId}
                    />
                  </p>
                </div>
              </div>
            </div>

            {/* 钱包卡片 */}
            <div className="bg-gradient-to-r from-[#FFF3E2] via-[#FCEACF] to-[#FFDBA6] rounded-xl p-4 mb-4 shadow-md">
              <div className="flex items-center gap-2 text-[#1F2937]">
                <Image
                  width={24}
                  height={24}
                  className="w-6 h-6"
                  src="https://storage.bizyair.cn/img/20250310/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp"
                  alt="Coin Icon"
                  priority
                  unoptimized
                />
                <span className="text-sm">BZ币余额</span>
              </div>
              <div className="flex justify-between items-center w-full text-[#1F2937] mt-3.5">
                <span className="text-[#B45309] text-2xl truncate overflow-hidden">
                  {userWallet?.total_balance || 0}
                  <span className="text-sm ml-1">币</span>
                </span>
                <button
                  className="h-8 px-3 rounded-full text-sm text-white text-center cursor-pointer bg-gradient-to-r from-[#FF740A] to-[#FFB200] hover:from-[#FFB200] hover:to-[#FFB200] flex items-center"
                  onClick={() => router.push('/wap/user/topup')}
                >
                  充值
                </button>
              </div>

              <div className="mt-4 -mx-4 -mb-4 py-3 px-4 bg-black/20 backdrop-blur-md">
                <div className="flex justify-between text-[#1F2937] ">
                  <div className="ml-1">
                    <span className="flex items-center gap-2">
                      <Image
                        width={20}
                        height={20}
                        className="w-5 h-5"
                        src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
                        alt="Silver Coin"
                        priority
                        unoptimized
                      />
                      赠送银币
                    </span>
                    <span className="block text-lg text-[#B45309] mt-1 font-medium">
                      {formatBalance(userWallet?.gift_balance || '0')}
                    </span>
                  </div>
                  <div>
                    <span className="flex items-center gap-2">
                      <Image
                        width={20}
                        height={20}
                        className="w-5 h-5"
                        src="https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp"
                        alt="Gold Coin"
                        priority
                        unoptimized
                      />
                      充值金币
                    </span>
                    <span className="block text-lg text-[#B45309] mt-1 font-medium">
                      {formatBalance(userWallet?.charge_balance || '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 功能按钮组 */}
            <div className="grid grid-cols-1 gap-3 mb-4">
              <button
                onClick={() => router.push('/wap/user/wallet')}
                className="flex items-center justify-center h-12 rounded-lg bg-[#1e293b] hover:bg-slate-800 transition-colors"
              >
                <IconWallet size={16} className="mr-2" />
                <span className="text-sm">我的钱包</span>
              </button>

              <button
                onClick={() => router.push('/wap/user/topup-history')}
                className="flex items-center justify-center h-12 rounded-lg bg-[#1e293b] hover:bg-slate-800 transition-colors"
              >
                <IconHistory size={16} className="mr-2" />
                <span className="text-sm">订单明细</span>
              </button>

              <button
                onClick={() => router.push('/wap/user/bill-history')}
                className="flex items-center justify-center h-12 rounded-lg bg-[#1e293b] hover:bg-slate-800 transition-colors"
              >
                <IconFileInvoice size={16} className="mr-2" />
                <span className="text-sm">消费账单</span>
              </button>

              <button
                onClick={() => router.push('/wap/user/api-key')}
                className="flex items-center justify-center h-12 rounded-lg bg-[#1e293b] hover:bg-slate-800 transition-colors"
              >
                <IconKey size={16} className="mr-2" />
                <span className="text-sm">API密钥</span>
              </button>
            </div>

            {/* 退出登录按钮 */}
            <button
              onClick={logout}
              className="w-full h-12 mt-4 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] transition-colors"
            >
              退出登录
            </button>
          </>
        )}
      </div>

      {/* 编辑个人信息模态框 */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="w-[80%] bg-[#1E1E2F] p-4 rounded-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-medium mb-4">编辑个人信息</DialogTitle>
          </DialogHeader>

          <div className="space-y-5">
            <div className="flex justify-center">
              <div
                className="relative w-20 h-20 group cursor-pointer"
                onClick={() => setShowAvatarModal(true)}
              >
                <img
                  width={80}
                  height={80}
                  src={
                    editAvatar ||
                    'https://storage.bizyair.cn/img/20250309/16Jt4mOF7VFsG30OHYKVK4SHe8rRISl3.webp'
                  }
                  alt="Avatar"
                  className="w-20 h-20 rounded-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <IconCamera size={24} color="white" />
                </div>
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-1 block">昵称 *</label>
              <Input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                placeholder="请输入昵称"
                maxLength={50}
                className="bg-[#000] border-[#000] text-white"
              />
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-1 block">个性签名</label>
              <Textarea
                value={editIntroduction}
                onChange={e => setEditIntroduction(e.target.value)}
                placeholder="请输入个性签名"
                maxLength={50}
                className="bg-[#000] border-[#000] text-white h-20"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1 border-[#334155] text-white hover:bg-[#334155]"
                onClick={() => setEditModalOpen(false)}
              >
                取消
              </Button>
              <Button
                className="flex-1 bg-[#7c3aed] hover:bg-[#6b2fb8]"
                onClick={handleUpdateInfo}
                disabled={updating}
              >
                {updating ? '更新中...' : '确认'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 选择头像模态框 */}
      <Dialog open={showAvatarModal} onOpenChange={setShowAvatarModal}>
        <DialogContent className="w-[60%] bg-[#1E1E2F] p-4 rounded-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-medium mb-4">选择头像</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-3">
            {avatarList.map((avatarUrl, index) => (
              <div
                key={index}
                className={`relative w-[160px] h-[160px] rounded-full overflow-hidden cursor-pointer transition-all ${
                  editAvatar === avatarUrl ? 'ring-2 ring-violet-500' : ''
                }`}
                onClick={() => handleAvatarSelect(avatarUrl)}
              >
                <img
                  src={avatarUrl}
                  alt={`Avatar ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
