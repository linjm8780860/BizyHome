'use client';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Gift, CheckCircle2 } from 'lucide-react';
import { clientFetch } from '@/utils/clientFetch';
import { useSearchParams } from 'next/navigation';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface RedemptionRecord {
  id?: string;
  code?: string;
  reward?: string;
  status?: 'redeemed' | 'pending' | 'failed';
  redeemed_at: string;
  issued_at: string;
  biz_item_name: string;
  biz_item_type: string;
}

export default function NotifyPage() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successReward, setSuccessReward] = useState<string | null>(null);

  // 兑换记录相关状态
  const [redemptionRecords, setRedemptionRecords] = useState<RedemptionRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [currentPage, setCurrentPage] = useState(10);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);

  // 获取兑换记录
  const fetchRedemptionRecords = async (page: number = 1) => {
    try {
      setLoadingRecords(true);
      const res = await clientFetch(
        `/x/v1/share/redemptions?current=${page}&page_size=${pageSize}`,
        {}
      );

      if (res && res.data && res.data.redemptions) {
        // 确保redemptions是数组格式
        const records = Array.isArray(res.data.redemptions) ? res.data.redemptions : [];
        setRedemptionRecords(records);
        // 计算总页数
        const total = res.data.total || 0;
        const pageSize = res.data.page_size || 10;
        const totalPages = Math.ceil(total / pageSize);
        setTotalPages(totalPages);
        setCurrentPage(page);
      } else {
        // 如果响应格式不符合预期，设置为空数组
        setRedemptionRecords([]);
        setTotalPages(0);
      }
    } catch (error) {
      console.error('获取兑换记录失败:', error);
      // 错误时设置为空数组
      setRedemptionRecords([]);
      setTotalPages(0);
    } finally {
      setLoadingRecords(false);
    }
  };

  const redeem = async (redeemCode: string) => {
    if (!redeemCode) return;
    try {
      setLoading(true);
      const res = await clientFetch(`/x/v1/share/${encodeURIComponent(redeemCode)}`, {});
      if (!res || res?.code === false || res?.status === 'error') {
        const msg = (res && (res.message || res.msg)) || '';
        throw new Error(msg || '兑换失败');
      }
      if (res?.data?.type != 'redeem_product') {
        const newWindow = window.open(
          `/community/models/publicity/${res.data.data.bizy_model_id}`,
          '_blank'
        );
        if (newWindow) {
          newWindow.focus();
        }
        return;
      }
      // 提取奖励信息
      const rewardName = res?.data?.data?.product_name || '奖励';
      setSuccessReward(rewardName);
      setShowSuccess(true);
      // 兑换成功后刷新记录列表
      fetchRedemptionRecords(1);
      setTimeout(() => {
        setShowSuccess(false);
        setCode('');
        setSuccessReward(null);
      }, 3000);
    } catch (e: any) {
      console.warn(e);
    } finally {
      setLoading(false);
      setCode('');
    }
  };

  useEffect(() => {
    const urlCode = searchParams?.get('code');
    if (urlCode) {
      setCode(urlCode);
      redeem(urlCode).finally(() => {
        // 移除 code 参数但不刷新页面
        sessionStorage.setItem('beforeChangePreviousPage', window.location.href);
        const url = new URL(window.location.href);
        url.searchParams.delete('code');
        window.history.replaceState({}, '', url.toString());
      });
    }
  }, [searchParams]);

  // 初始化时获取兑换记录
  useEffect(() => {
    fetchRedemptionRecords(1);
  }, []);

  // 处理分页变化
  const handlePageChange = (page: number) => {
    fetchRedemptionRecords(page);
  };

  // 格式化日期
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 获取状态显示文本和样式
  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'redeemed':
        return { text: '已兑换', className: 'bg-green-600 text-white' };
      case 'pending':
        return { text: '处理中', className: 'bg-yellow-600 text-gray-900' };
      case 'failed':
        return { text: '兑换失败', className: 'bg-red-600 text-white' };
      default:
        return { text: '未知', className: 'bg-gray-600 text-white' };
    }
  };

  return (
    <>
      <div className="flex-1 pt-8 h-full overflow-auto scrollbar-custom">
        <div className="max-w-[900px] mx-auto px-6 pb-10">
          <div className="w-full border rounded-md border-slate-700 py-4">
            <h3 className="flex justify-center text-xl font-bold items-center">
              <Gift className="w-5 h-5" />
              兑换奖励
            </h3>
            <p className="text-gray-300 text-sm text-center pt-2">
              请在下方输入您的兑换码，点击兑换按钮即可获得相应奖励
            </p>
            <div className="px-4 flex gap-2 pt-4 w-[60%] mx-auto">
              <Input
                className="bg-gray-800/60"
                value={code}
                onChange={e => setCode(e.target.value)}
              />
              <Button
                disabled={loading}
                onClick={() => redeem(code)}
                className="bg-[#6E29F6] text-white hover:bg-[#5a21cc]"
              >
                {loading ? '兑换中...' : '立即兑换'}
              </Button>
            </div>
            <p className="text-center pt-4 text-gray-300 text-sm">
              兑换码通常为6-10位字母数字组合，区分大小写
            </p>
          </div>

          {/* 兑换记录列表 */}
          <div className="w-full border rounded-md border-slate-700 p-4 mt-6">
            <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
              <Gift className="w-5 h-5" />
              兑换记录
              {loadingRecords && <span className="text-sm text-gray-400">加载中...</span>}
            </h3>

            {(!Array.isArray(redemptionRecords) || redemptionRecords.length === 0) &&
            !loadingRecords ? (
              <div className="text-center py-8 text-gray-400">暂无兑换记录</div>
            ) : (
              <div className="space-y-3">
                {Array.isArray(redemptionRecords) &&
                  redemptionRecords.map((record, index) => {
                    const statusInfo = getStatusDisplay(record.status || 'redeemed');
                    return (
                      <div
                        key={`${record.redeemed_at}-${index}`}
                        className="w-full border rounded-md border-slate-700 p-4 flex justify-between items-center"
                      >
                        <div className="flex gap-3 items-center">
                          <Gift className="w-5 h-5 text-purple-400" />
                          <div>
                            <h4 className="text-white font-semibold">{record.biz_item_name}</h4>
                            <p className="text-gray-300 text-sm">
                              {record.code
                                ? `兑换码: ${record.code}`
                                : `类型: ${record.biz_item_type}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`${statusInfo.className} rounded-md px-2 py-1 text-sm inline-flex`}
                          >
                            {statusInfo.text}
                          </span>
                          <span className="text-gray-400 text-sm">
                            {formatDate(record.redeemed_at || record.issued_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
          {/* 分页 */}
          {totalPages > 1 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => handlePageChange(currentPage - 1)}
                    className={
                      currentPage <= 1
                        ? 'pointer-events-none opacity-50 select-none'
                        : 'cursor-pointer select-none'
                    }
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        isActive={currentPage === pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className="cursor-pointer select-none"
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    onClick={() => handlePageChange(currentPage + 1)}
                    className={
                      currentPage >= totalPages
                        ? 'pointer-events-none opacity-50 select-none'
                        : 'cursor-pointer select-none'
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      </div>

      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"></div>
          <div className="relative z-10 w-[320px] rounded-xl bg-gradient-to-br ">
            <div className="rounded-xl bg-slate-900 p-6 text-center">
              <div className="mx-auto mb-3 h-14 w-14 rounded-full bg-green-500/20 flex items-center justify-center animate-pulse">
                <CheckCircle2 className="h-9 w-9 text-green-400" />
              </div>
              <h4 className="text-white text-lg font-semibold">兑换成功</h4>
              {successReward && (
                <p className="text-green-400 text-base font-medium mt-2">
                  恭喜获得：{successReward}
                </p>
              )}
              {/* {resultMsg && <p className="text-slate-300 text-sm mt-1">{resultMsg}</p>} */}
              <div className="mt-4">
                <Button
                  className="bg-[#6E29F6] hover:bg-[#5a21cc] text-white"
                  onClick={() => {
                    setShowSuccess(false);
                    setSuccessReward(null);
                  }}
                >
                  我知道了
                </Button>
              </div>
            </div>
          </div>

          {/* 背景粒子 */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-10 left-1/4 h-24 w-24 rounded-full bg-fuchsia-500/30 blur-2xl animate-float-slow"></div>
            <div className="absolute top-1/3 right-20 h-28 w-28 rounded-full bg-indigo-500/30 blur-2xl animate-float"></div>
            <div className="absolute bottom-10 left-10 h-20 w-20 rounded-full bg-purple-500/30 blur-2xl animate-float-slow"></div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes pop {
          0% {
            transform: scale(0.9);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-pop {
          animation: pop 0.25s ease-out;
        }
        @keyframes fadeIn {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
        .animate-fade-in {
          animation: fadeIn 0.2s ease-out;
        }
        @keyframes float {
          0% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
          100% {
            transform: translateY(0);
          }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
        .animate-float-slow {
          animation: float 6s ease-in-out infinite;
        }
      `}</style>
    </>
  );
}
