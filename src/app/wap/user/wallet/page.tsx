'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { formatCoinAmount } from '@/lib/utils';
import { IconChevronLeft, IconCalendarTime } from '@tabler/icons-react';
import { useUserStore } from '@/store/userStore';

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

// BZ币数据类型定义
interface CoinItem {
  id: number;
  amount: string;
  coin_type: 1 | 2; // 1: 银币, 2: 金币
  expired_at: string;
}

interface CoinsData {
  total: number;
  list: CoinItem[];
}

// 过期时间选项
const expireDaysOptions = [
  { label: '1天内', value: '1' },
  { label: '7天内', value: '7' },
  { label: '15天内', value: '15' },
  { label: '1月内', value: '31' },
  { label: '1年内', value: '372' },
];

export default function WalletPage() {
  const router = useRouter();
  const { toast } = useToast();
  // 使用userStore获取钱包信息
  const { wallet: userWallet, fetchUserWallet } = useUserStore();
  const [loading, setLoading] = useState(false);

  // 币种列表状态
  const [activeTab, setActiveTab] = useState<'all' | '1' | '2'>('all');
  const [expireDays, setExpireDays] = useState<string>('372');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [coinsLoading, setCoinsLoading] = useState<boolean>(true);
  const [coinsData, setCoinsData] = useState<CoinsData>({ total: 0, list: [] });
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [pageSize] = useState<number>(10);
  const [error, setError] = useState<string | null>(null);

  // 加载钱包数据
  const loadWalletData = useCallback(async () => {
    setLoading(true);
    try {
      // 检查是否已登录
      const authToken = Cookies.get('auth_token');
      if (!authToken) {
        router.push('/');
        return;
      }

      // 使用userStore获取钱包信息，强制刷新
      await fetchUserWallet(true);
    } catch (error) {
      console.error('获取钱包数据失败:', error);
      toast({
        title: '加载失败',
        description: '无法获取钱包数据，请稍后再试。',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [router, toast, fetchUserWallet]);

  // 加载BZ币数据
  const loadCoinsData = useCallback(async () => {
    setCoinsLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        expire_days: expireDays,
        current: currentPage.toString(),
        page_size: pageSize.toString(),
      };
      if (activeTab !== 'all') {
        params.coin_type = activeTab;
      }
      const response = await clientFetch('/y/v1/coins', {
        method: 'GET',
        param: params,
      });
      if (response.data) {
        // 确保我们正确处理各种可能的数据结构
        let coins;

        if (response.data) {
          coins = response.data;
        } else {
          coins = response.data;
        }
        const list = response.data.list || [];
        if (currentPage === 1 || coins.total !== undefined) {
          const total = typeof coins.total === 'number' ? coins.total : list.length;
          setTotalRecords(total);
        }
        setCoinsData({
          total: response.data.total || list.length,
          list: list,
        });
      } else {
        setError('获取BZ币数据失败');
        setCoinsData({ total: 0, list: [] });
      }
    } catch (error) {
      console.error('获取BZ币数据错误:', error);
      setError('获取BZ币数据时发生错误');
      setCoinsData({ total: 0, list: [] });
    } finally {
      setCoinsLoading(false);
    }
  }, [activeTab, expireDays, currentPage, pageSize]);

  // 每行是否即将过期(小于一天)
  const isExpiringSoon = (expiredAt: string) => {
    try {
      const expireDate = new Date(expiredAt).getTime();
      const now = Date.now();
      const daysLeft = Math.ceil((expireDate - now) / (1000 * 60 * 60 * 24));
      return daysLeft <= 1;
    } catch (error) {
      console.error('计算过期时间错误:', error);
      return false;
    }
  };

  // 处理标签切换
  const handleTabChange = (tab: 'all' | '1' | '2') => {
    setActiveTab(tab);
    setCurrentPage(1);
    setTotalRecords(0);
  };

  // 处理过期时间变更
  const handleExpireDaysChange = (days: string) => {
    setExpireDays(days);
    setCurrentPage(1);
    setTotalRecords(0);
  };

  // 处理分页变更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 计算总页数
  const totalPages = Math.ceil((totalRecords || 0) / pageSize);

  // 页面加载时获取数据
  useEffect(() => {
    loadWalletData();
  }, [loadWalletData]);

  // 当筛选条件或页数变化时重新加载币种数据
  useEffect(() => {
    loadCoinsData();
  }, [activeTab, expireDays, currentPage, loadCoinsData]);

  return (
    <div className="bg-[#020617] min-h-screen text-white">
      {/* 顶部导航 - 固定 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-[#020617] z-20 border-b border-gray-800">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <h1 className="ml-4 text-lg font-medium">我的钱包</h1>
      </div>

      {/* 主要内容容器 - 固定头部下方 */}
      <div className="pt-14 flex flex-col h-[calc(100vh-3.5rem)]">
        {/* 固定头部区域 - 使用sticky定位 */}
        <div className="sticky top-14 bg-[#020617] z-10">
          <div className="px-4 pt-4 pb-3">
            {loading ? (
              <div className="h-[200px] flex justify-center items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
              </div>
            ) : (
              <>
                {/* 总余额卡片 */}
                <div className="bg-gradient-to-r from-[#FFF3E2] via-[#FCEACF] to-[#FFDBA6] rounded-xl p-5 mb-4 shadow-md">
                  <div className="flex items-center gap-2 text-[#1F2937]">
                    <img
                      className="w-6 h-6"
                      src="https://storage.bizyair.cn/img/20250310/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp"
                      alt="Coin Icon"
                    />
                    <span className="text-sm">我的BZ币</span>
                  </div>
                  <div className="text-center mt-4">
                    <span className="text-[#B45309] text-4xl font-semibold truncate overflow-hidden block">
                      {userWallet?.total_balance || 0}
                    </span>
                    <span className="text-[#B45309] text-sm mt-1 inline-block">
                      共计 {userWallet?.total_balance_amount || '0.00'}
                    </span>
                  </div>
                  <button
                    className="w-full h-10 mt-4 rounded-full text-sm text-white text-center cursor-pointer bg-gradient-to-r from-[#FF740A] to-[#FFB200] hover:from-[#FFB200] hover:to-[#FFB200] flex items-center justify-center"
                    onClick={() => router.push('/wap/user/topup')}
                  >
                    充值
                  </button>
                </div>

                {/* 余额详情卡片 - 改为横向排列 */}
                <div className="bg-[#0f172a] rounded-xl mb-4 shadow-md overflow-hidden">
                  <div className="grid grid-cols-2 divide-x divide-gray-800">
                    {/* 充值金币 */}
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <img
                          className="w-6 h-6"
                          src="https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp"
                          alt="Gold Coin"
                        />
                        <span className="text-sm">金币</span>
                      </div>
                      <span className="text-amber-500 text-lg block">
                        {formatCoinAmount(userWallet?.charge_balance || '0')}
                      </span>
                    </div>

                    {/* 赠送银币 */}
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <img
                          className="w-6 h-6"
                          src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
                          alt="Silver Coin"
                        />
                        <span className="text-sm">银币</span>
                      </div>
                      <span className="text-amber-500 text-lg block">
                        {formatCoinAmount(userWallet?.gift_balance || '0')}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 筛选区域 */}
            <div className="flex justify-between items-center mb-3">
              <div className="inline-flex rounded overflow-hidden bg-[#1e293b]">
                <button
                  className={`px-3 py-2 text-xs transition-colors ${activeTab === 'all' ? 'bg-[#334155]' : 'hover:bg-[#1e2a3d]'}`}
                  onClick={() => handleTabChange('all')}
                >
                  全部
                </button>
                <button
                  className={`px-3 py-2 text-xs flex items-center gap-1 transition-colors ${activeTab === '1' ? 'bg-[#334155]' : 'hover:bg-[#1e2a3d]'}`}
                  onClick={() => handleTabChange('1')}
                >
                  银币
                  <div className="w-4 h-4 rounded-full bg-gray-400 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-white"></div>
                  </div>
                </button>
                <button
                  className={`px-3 py-2 text-xs flex items-center gap-1 transition-colors ${activeTab === '2' ? 'bg-[#334155]' : 'hover:bg-[#1e2a3d]'}`}
                  onClick={() => handleTabChange('2')}
                >
                  金币
                  <div className="w-4 h-4 rounded-full bg-yellow-500 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-yellow-300"></div>
                  </div>
                </button>
              </div>

              <div className="flex items-center">
                <span className="mr-1 text-xs text-gray-400">过期时间</span>
                <div className="relative">
                  <select
                    className="appearance-none bg-[#1e293b] border border-[#334155] rounded-md pl-3 pr-8 py-1 text-xs focus:outline-none min-w-[80px]"
                    value={expireDays}
                    onChange={e => handleExpireDaysChange(e.target.value)}
                  >
                    {expireDaysOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                    <svg
                      className="w-4 h-4 text-gray-400"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* 表格标题 */}
            <div className="grid grid-cols-2 bg-[#1e293b] text-gray-400 text-xs px-4 py-2 rounded-t-md">
              <div>数额</div>
              <div>过期时间</div>
            </div>
          </div>
        </div>

        {/* 滚动区域 - 列表内容 使用flex-1自动填充剩余空间 */}
        <div className="flex-1 overflow-y-auto px-4 pb-16">
          {coinsLoading ? (
            <div className="flex items-center justify-center h-[150px]">
              <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-violet-600"></div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-[150px] text-red-400 text-sm">
              {error}
            </div>
          ) : coinsData.list && coinsData.list.length > 0 ? (
            <>
              {coinsData.list.map((item, index) => (
                <div
                  key={index}
                  className={`grid grid-cols-2 px-4 py-3 border-b border-[#1e293b] ${isExpiringSoon(item.expired_at) ? 'text-red-400' : ''}`}
                >
                  <div className="flex items-center">
                    <span className="mr-2 text-sm">{item.amount}</span>
                    {item.coin_type === 1 ? (
                      <div className="w-4 h-4 rounded-full bg-gray-400 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-white"></div>
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full bg-yellow-500 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-yellow-300"></div>
                      </div>
                    )}
                  </div>
                  <div className="text-sm flex items-center">
                    <IconCalendarTime size={14} className="mr-1 text-gray-400" />
                    {item.expired_at}
                  </div>
                </div>
              ))}

              {/* 分页组件 */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-4 mb-6">
                  <button
                    className="w-8 h-8 rounded flex items-center justify-center text-xs bg-[#1e293b] disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                  >
                    &lt;
                  </button>
                  <span className="text-xs">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    className="w-8 h-8 rounded flex items-center justify-center text-xs bg-[#1e293b] disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={currentPage === totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                  >
                    &gt;
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-[150px] text-gray-500 text-sm">
              <IconCalendarTime size={32} className="mb-2 text-gray-600" />
              暂无币种数据
            </div>
          )}

          {/* 说明 */}
          {/* <div className="mt-6 px-1 mb-10">
            <h3 className="text-lg font-medium mb-3">余额说明</h3>
            <ul className="text-sm text-gray-400 space-y-2">
              <li>• 充值金币：通过购买充值获得的金币，可长期使用。</li>
              <li>• 赠送银币：系统赠送的银币，有效期为15天，请注意使用时间。</li>
              <li>• 消费顺序：使用BizyAir服务时，系统将优先消耗即将过期的赠送银币。</li>
            </ul>
          </div> */}
        </div>
      </div>
    </div>
  );
}
