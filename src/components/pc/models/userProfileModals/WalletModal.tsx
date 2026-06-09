'use client';
import React, { useState, useEffect, useCallback } from 'react';
// import { Dialog } from "@/components/ui/dialog";
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';

interface WalletModalProps {
  expiringGoldAmount: number | string;
  expiringSilverAmount: number | string;
  defaultTab?: 'all' | '1' | '2';
}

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

const WalletModal: React.FC<WalletModalProps> = ({
  expiringGoldAmount = 0,
  expiringSilverAmount = 0,
  defaultTab = 'all',
}) => {
  // 状态
  const [activeTab, setActiveTab] = useState<'all' | '1' | '2'>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const [expireDays, setExpireDays] = useState<string>('372');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [coinsData, setCoinsData] = useState<CoinsData>({ total: 0, list: [] });
  const [pageSize] = useState<number>(10);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // 加载BZ币数据
  const loadCoinsData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        expire_days: expireDays,
        current: currentPage.toString(),
        page_size: pageSize.toString(),
      };

      // 只有当不是"全部"选项时，才添加币种类型
      if (activeTab !== 'all') {
        params.coin_type = activeTab;
      }

      const response = await clientFetch('/y/v1/coins', {
        method: 'GET',
        param: params,
      });

      if (response.data) {
        let coins;
        if (response.data) {
          // 如果数据在data.data中
          coins = response.data;
        } else {
          // 如果数据直接在data中
          coins = response.data;
        }

        // 确保coins有正确的结构
        if (coins && typeof coins === 'object') {
          // 确保list字段存在且为数组
          const list = Array.isArray(coins.list) ? coins.list : [];
          const total =
            currentPage === 1 || !coinsData.total
              ? typeof coins.total === 'number'
                ? coins.total
                : list.length
              : coinsData.total;

          setCoinsData({
            total: total,
            list: list,
          });
        } else {
          console.error('BZ币数据格式不正确:', coins);
          setError('BZ币数据格式不正确');
          setCoinsData({ total: 0, list: [] });
        }
      } else {
        console.error('获取BZ币数据失败:', response.error);
        setError('获取BZ币数据失败');
        setCoinsData({ total: 0, list: [] });
        toast({
          title: '加载失败',
          description: '无法获取BZ币数据，请稍后再试。',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('获取BZ币数据错误:', error);
      setError('获取BZ币数据时发生错误');
      setCoinsData({ total: 0, list: [] });
      toast({
        title: '加载失败',
        description: '无法获取BZ币数据，请稍后再试。',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, expireDays, currentPage, pageSize, toast]);

  // 当筛选条件或页数变化时重新加载数据
  useEffect(() => {
    loadCoinsData();
  }, [activeTab, expireDays, currentPage, loadCoinsData]);

  // 每行是否即将过期（小于一天）
  const isExpiringSoon = (expiredAt: string) => {
    try {
      const expireDate = new Date(expiredAt).getTime();
      const now = Date.now();
      const daysLeft = Math.ceil((expireDate - now) / (1000 * 60 * 60 * 24));
      return daysLeft <= 1;
    } catch (e) {
      console.error('计算即将过期时间错误:', e);
      return false;
    }
  };

  // 分页处理
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 计算总页数
  const totalPages = Math.ceil((coinsData?.total || 0) / pageSize);

  return (
    <div className="w-full">
      {/* 头部区域 */}
      <div className="flex items-center pb-2 px-4 pt-4">
        <div className="flex items-center">
          <h2 className="text-xl font-semibold">我的 BZ 币</h2>
        </div>
      </div>

      <p className="text-xs text-gray-400 mb-4 mt-2 px-4">
        查看您即将过期的BZ币列表，并进行筛选查看。
      </p>

      {/* 余额显示区 */}
      <div className="flex gap-3 mb-4 px-4">
        <div className="flex-1 bg-[#0e172a] p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 rounded-full bg-yellow-500 flex items-center justify-center">
              <img
                src="https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp"
                alt=""
                className="w-3 h-3"
              />
            </div>
            <span className="text-xs">即将过期的金币总额</span>
          </div>
          <p className="text-yellow-400 text-2xl font-bold">{expiringGoldAmount}</p>
        </div>

        <div className="flex-1 bg-[#0e172a] p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 rounded-full bg-gray-400 flex items-center justify-center">
              <img
                src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
                alt=""
                className="w-3 h-3"
              />
            </div>
            <span className="text-xs">即将过期的银币总额</span>
          </div>
          <p className="text-gray-300 text-2xl font-bold">{expiringSilverAmount}</p>
        </div>
      </div>

      {/* 筛选区域 */}
      <div className="flex justify-between items-center mb-3 px-4">
        <div className="inline-flex rounded overflow-hidden bg-[#1e293b]">
          <button
            className={`px-4 py-2 text-xs transition-colors ${activeTab === 'all' ? 'bg-[#334155]' : 'hover:bg-[#1e2a3d]'}`}
            onClick={() => setActiveTab('all')}
          >
            全部
          </button>
          <button
            className={`px-3 py-2 text-xs flex items-center gap-1 transition-colors ${activeTab === '1' ? 'bg-[#334155]' : 'hover:bg-[#1e2a3d]'}`}
            onClick={() => setActiveTab('1')}
          >
            银币
            <div className="w-4 h-4 rounded-full bg-gray-400 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-white"></div>
            </div>
          </button>
          <button
            className={`px-3 py-2 text-xs flex items-center gap-1 transition-colors ${activeTab === '2' ? 'bg-[#334155]' : 'hover:bg-[#1e2a3d]'}`}
            onClick={() => setActiveTab('2')}
          >
            金币
            <div className="w-4 h-4 rounded-full bg-yellow-500 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-yellow-300"></div>
            </div>
          </button>
        </div>

        <div className="flex items-center">
          <span className="mr-1 text-xs text-gray-400">有效期至:</span>
          <div className="relative">
            <select
              className="appearance-none bg-[#1e293b] border border-[#334155] rounded-md pl-3 pr-8 py-1 text-xs focus:outline-none min-w-[80px]"
              value={expireDays}
              onChange={e => setExpireDays(e.target.value)}
            >
              <option value="372">1年内</option>
              {expireDaysOptions
                .filter(o => o.value !== '372')
                .map(option => (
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
      <div className="grid grid-cols-2 bg-[#1e293b] text-gray-400 text-xs px-6 py-2 mx-4 rounded-t-md">
        <div className="text-left">数额</div>
        <div className="text-right">有效期至</div>
      </div>

      {/* 表格内容 */}
      <div className="min-h-[200px] max-h-[30vh] overflow-y-auto px-4 scrollbar-custom">
        {loading && (
          <div key="loading-state" className="flex items-center justify-center h-[150px]">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        )}

        {!loading && error && (
          <div
            key="error-state"
            className="flex items-center justify-center h-[150px] text-red-400 text-sm"
          >
            {error}
          </div>
        )}
        {!loading && !error && coinsData.list && coinsData.list.length > 0 && (
          <div key="data-state" className="pb-2">
            {coinsData.list.map(item => (
              <div
                key={item.id || `item-${Math.random()}`}
                className={`grid grid-cols-2 px-6 py-3 border-b border-[#1e293b] ${isExpiringSoon(item.expired_at) ? 'text-red-400' : ''}`}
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
                <div className="text-sm text-right">{item.expired_at}</div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && (!coinsData.list || coinsData.list.length === 0) && (
          <div
            key="empty-state"
            className="flex items-center justify-center h-[150px] text-gray-500 text-sm"
          >
            暂无数据
          </div>
        )}
      </div>
      {!loading && totalPages > 1 && (
        <div className="px-4 pb-4">
          <div className="flex justify-center items-center gap-2 mt-4">
            <button
              className="w-6 h-6 rounded flex items-center justify-center text-xs disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              &lt;
            </button>
            <span className="text-xs">
              {currentPage} / {totalPages}
            </span>
            <button
              className="w-6 h-6 rounded flex items-center justify-center text-xs disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              &gt;
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletModal;
