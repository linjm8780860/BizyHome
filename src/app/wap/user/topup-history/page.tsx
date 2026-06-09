'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { formatCoinAmount } from '@/lib/utils';
import { IconChevronLeft, IconCopy, IconRefresh } from '@tabler/icons-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import QrCodeDisplay from '@/components/common/QrCodeDisplay';
import { usePaymentStatus } from '@/hooks/use-payment-status';
import { eventManager } from '@/lib/eventManager';

// 订单数据接口
interface OrderData {
  order_no: string;
  product_name: string;
  created_at: string;
  amount: number;
  platform: string;
  status: string;
  expire_at?: string;
  product_id?: string;
}

interface PayListData {
  total: number;
  list: OrderData[];
}

// 订单状态选项
const orderOptions = [
  { value: '', label: '全部', color: '' },
  { value: 'success', label: '支付成功', color: '#16A34A' },
  { value: 'not_pay', label: '未支付', color: '#F59E0B' },
  { value: 'refund', label: '退款中', color: '#3B82F6' },
  { value: 'refund_processing', label: '退款处理中', color: '#F59E0B' },
  { value: 'refund_success', label: '退款成功', color: '#16A34A' },
  { value: 'refund_closed', label: '退款关闭', color: '#16A34A' },
  { value: 'refund_abnormal', label: '退款异常', color: '#EF4444' },
];

export default function TopupHistoryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [payList, setPayList] = useState<PayListData>({ total: 0, list: [] });
  const [currentOrder, setCurrentOrder] = useState<OrderData | null>(null);
  const pageSize = 5; // 移动端每页显示较少记录

  // 使用支付状态Hook
  const payment = usePaymentStatus({
    onSuccess: () => {
      // 支付成功后刷新订单列表
      fetchPaymentHistory();
      // 通知用户信息更新(如果需要更新用户余额等信息)
      eventManager.emit('user:update');
    },
    onFailed: () => {
      toast({
        title: '支付失败',
        description: '请重新发起支付',
        variant: 'destructive',
      });
    },
  });

  // 计算总页数
  const pageCount = Math.ceil(payList.total / pageSize);

  // 获取支付记录
  const fetchPaymentHistory = useCallback(async () => {
    try {
      setLoading(true);

      // 检查是否已登录
      const authToken = Cookies.get('auth_token');
      if (!authToken) {
        router.push('/');
        return;
      }

      let url = `/y/v1/pay/page?current=${currentPage}&page_size=${pageSize}`;
      if (statusFilter) {
        url += `&status=${statusFilter}`;
      }

      const response = await clientFetch(url, {
        method: 'GET',
      });

      if (response?.data) {
        const { total, list } = response.data;
        setPayList({ total: total || 0, list: list || [] });
      } else {
        console.error('获取充值记录失败:', response);
      }
    } catch (error) {
      console.error('获取充值记录出错:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, router, toast]);

  // 初始加载和状态/页码变更时重新获取数据
  useEffect(() => {
    fetchPaymentHistory();
  }, [currentPage, statusFilter, fetchPaymentHistory]);

  // 处理筛选状态变更
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  // 处理分页变更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 复制订单号
  const copyOrderNo = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast({
      title: '订单号已复制',
      duration: 3000,
      className: 'bg-green-500/60 text-white border-green-600',
    });
  };

  // 获取状态标签和颜色
  const getStatusInfo = (status: string) => {
    const statusOption = orderOptions.find(option => option.value === status);
    return {
      label: statusOption?.label || '未知状态',
      color: statusOption?.color || '#94A3B8',
    };
  };

  // 处理支付按钮点击
  const handlePayButtonClick = async (order: OrderData) => {
    try {
      setCurrentOrder(order);

      if (order.status === 'not_pay') {
        setLoading(true);
        const response = await clientFetch(`/y/v1/pay/orders/${order.order_no}`, {
          method: 'GET',
        });

        if (response?.data?.url) {
          // 设置支付数据并显示二维码
          payment.setPaymentData({
            orderNo: order.order_no,
            codeUrl: response.data.url,
            expireAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          });

          // 启动倒计时和状态检查
          payment.startCountdown(new Date(Date.now() + 15 * 60 * 1000).toISOString());
          payment.startStatusCheck(order.order_no);
          payment.setShowQrCode(true);
        } else {
          throw new Error('获取支付二维码失败');
        }

        setLoading(false);
      } else {
        toast({
          title: '订单状态错误',
          description: '只能对未支付的订单进行支付操作',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('获取支付二维码出错:', error);
      toast({
        title: '获取支付二维码出错',
        description: '请稍后再试',
        variant: 'destructive',
      });
      setLoading(false);
    }
  };

  // 处理退单按钮点击
  const handleCancelOrder = async (orderNo: string) => {
    try {
      await clientFetch(`/y/v1/pay/orders/${orderNo}`, {
        method: 'DELETE',
      });
      toast({
        title: '退单成功',
        description: '订单已取消',
        duration: 3000,
        className: 'bg-green-500/60 text-white border-green-600',
      });
      // 刷新订单列表
      fetchPaymentHistory();
    } catch (error) {
      console.error('退单请求失败:', error);
      toast({
        title: '退单请求失败',
        description: '请稍后再试',
        variant: 'destructive',
      });
    }
  };

  // 刷新二维码
  const refreshQrCode = async () => {
    if (currentOrder?.product_id) {
      await payment.refreshQrCode(currentOrder.product_id);
    } else {
      toast({
        title: '无法刷新二维码',
        description: '请重新发起支付',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="bg-[#020617] min-h-screen text-white pb-16">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-[#020617] z-10 border-b border-gray-800">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <h1 className="ml-4 text-lg font-medium">订单明细</h1>
      </div>

      <div className="mt-16 px-4">
        {/* 筛选条件 */}
        <div className="my-4">
          <div className="relative w-full">
            <select
              className="w-full appearance-none bg-[#1e293b] border border-[#334155] rounded-lg pl-4 pr-10 py-2.5 text-sm focus:outline-none"
              value={statusFilter}
              onChange={handleStatusChange}
            >
              {orderOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
              <svg
                className="w-5 h-5 text-gray-400"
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

        {/* 订单列表 */}
        {loading ? (
          <div className="flex justify-center items-center h-[300px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        ) : payList.list.length > 0 ? (
          <div className="space-y-4">
            {payList.list.map(item => {
              const statusInfo = getStatusInfo(item.status);
              return (
                <div
                  key={item.order_no}
                  className="bg-[#0f172a] rounded-lg p-4 border border-[#1e293b]"
                >
                  {/* 订单头部 */}
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center">
                      <div
                        className="w-2.5 h-2.5 rounded-full mr-2"
                        style={{ backgroundColor: statusInfo.color }}
                      ></div>
                      <span style={{ color: statusInfo.color }} className="text-sm font-medium">
                        {statusInfo.label}
                      </span>
                    </div>
                    <span className="text-sm text-gray-400">{item.created_at}</span>
                  </div>

                  {/* 订单内容 */}
                  <div className="mb-3">
                    <div className="flex items-center mb-2">
                      <span className="text-sm text-gray-400 mr-1">订单号:</span>
                      <div className="text-sm truncate max-w-[200px]">{item.order_no}</div>
                      <button onClick={() => copyOrderNo(item.order_no)} className="ml-1">
                        <IconCopy size={14} className="text-gray-400" />
                      </button>
                    </div>
                    <div className="flex items-center mb-2">
                      <span className="text-sm text-gray-400 mr-1">商品名称:</span>
                      <div className="text-sm">{item.product_name}</div>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm text-gray-400 mr-1">交易金额:</span>
                      <div className="flex items-center">
                        {item.platform === 'wechat' ? (
                          <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24">
                            <path
                              fill="#00C800"
                              d="M12 3C6.656 3 2 6.643 2 11.5c0 2.798 1.577 5.223 3.906 6.744c.174.383.143.852.115 1.293c-.01.16-.021.316-.021.463a1 1 0 0 0 1 1c1.25 0 2.071-.411 2.639-.81c.197-.14.357-.272.45-.345q.93.154 1.911.155c5.344 0 10-3.643 10-8.5a7.43 7.43 0 0 0-.96-3.658l-.003.002l-11 7a1 1 0 0 1-1.405-.348l-2-3.5a1 1 0 0 1 1.383-1.353l1.58.947a1 1 0 0 0 .944.046l9.297-4.427C17.974 4.228 15.103 3 12 3"
                            />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 mr-1" viewBox="0 0 48 48">
                            <path
                              fill="#00A0E9"
                              d="M24 0C37.2548 0 48 10.7452 48 24C48 37.2548 37.2548 48 24 48C10.7452 48 0 37.2548 0 24C0 10.7452 10.7452 0 24 0ZM24 4.36364C13.1551 4.36364 4.36364 13.1551 4.36364 24C4.36364 34.8449 13.1551 43.6364 24 43.6364C30.7379 43.6364 36.6832 40.2427 40.2199 35.0715C38.7865 34.647 36.4967 33.9121 33.537 32.6689C32.3002 32.1494 30.4531 31.3299 27.9958 30.2104C25.0556 33.1735 20.769 36 16.1742 36C12.9855 35.9844 7.63636 34.3728 7.63636 29.3458C7.63636 24.3188 12.5923 23.1225 15.8076 23.1225C17.7535 23.1225 21.1973 24.1964 26.1389 26.3443L26.2149 26.3741C27.5413 24.7514 28.4513 22.867 28.9459 20.7208L29.0455 20.2571L20.3944 20.2571C19.0841 20.257 17.6773 20.2569 16.1742 20.2568V17.9371L22.032 17.9367V15.0371L13.8306 15.0375V13.2977L22.032 13.2971L22.033 9.81818H26.72L26.7196 13.2971L36.0941 13.2977V15.0375L26.7196 15.0371V17.9367L34.2059 17.9371V20.2571C32.85 20.257 31.4305 20.2569 30 20.2568C30 20.2568 30.6736 23.1291 33.8347 19.91L33.7506 20.2568C33.4061 21.5023 32.6313 23.3162 31.4262 25.6986C31.1062 26.3312 30.6437 27.0626 30.0599 27.838C31.904 28.5215 33.771 29.1844 35.6605 29.8275C38.1068 30.6601 40.2216 31.3339 42.005 31.8487C43.0543 29.445 43.6364 26.7905 43.6364 24C43.6364 13.1551 34.8449 4.36364 24 4.36364Z"
                            />
                          </svg>
                        )}
                        <span className="text-amber-500">
                          {formatCoinAmount(item.amount / 100)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  {item.status === 'not_pay' && (
                    <div className="flex space-x-3 mt-4">
                      <button
                        className="flex-1 h-9 rounded-md bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm transition-colors"
                        onClick={() => handlePayButtonClick(item)}
                      >
                        支付
                      </button>
                      <button
                        className="flex-1 h-9 rounded-md bg-[#1e293b] border border-[#334155] hover:bg-[#0f172a] text-white text-sm transition-colors"
                        onClick={() => handleCancelOrder(item.order_no)}
                      >
                        退单
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-[400px] text-gray-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            <p className="mt-4">暂无订单记录</p>
          </div>
        )}

        {/* 分页 */}
        {pageCount > 1 && (
          <div className="flex justify-center mt-6">
            <div className="flex space-x-2">
              {Array.from({ length: pageCount }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => handlePageChange(i + 1)}
                  className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
                    currentPage === i + 1
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#1e293b] hover:bg-[#334155]'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 微信支付弹窗 */}
      <Dialog
        open={payment.showQrCode}
        onOpenChange={open => {
          if (!open) {
            payment.closePaymentDialog();
          }
        }}
      >
        <DialogContent className="max-w-[600px] bg-[#0f172a] border-[#1e293b]">
          <DialogTitle className="text-xl font-bold mb-4 text-center">微信支付</DialogTitle>
          <div className="flex flex-col items-center">
            {payment.paymentData?.codeUrl && (
              <QrCodeDisplay
                codeUrl={payment.paymentData.codeUrl}
                loading={payment.loading}
                size={600}
              />
            )}
            <p className="text-sm text-center my-3">请使用微信扫一扫，扫描二维码完成支付</p>
            <p className="text-sm text-center text-slate-400">
              二维码有效期: {payment.remainingTime}
            </p>

            {payment.expiryTimestamp <= 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 rounded-md">
                <button
                  onClick={refreshQrCode}
                  className="p-2 rounded-full mb-2 hover:bg-slate-700"
                  disabled={payment.loading}
                >
                  {payment.loading ? (
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
                  ) : (
                    <IconRefresh size={32} stroke={1.5} className="text-white" />
                  )}
                </button>
                <p className="text-white">二维码已过期，点击刷新</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 支付结果弹窗 */}
      <Dialog open={payment.showResult} onOpenChange={payment.setShowResult}>
        <DialogContent className="max-w-[300px] bg-[#0f172a] border-[#1e293b]">
          <DialogTitle className="sr-only">支付结果</DialogTitle>
          <div className="flex flex-col items-center p-6">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M20 6L9 17L4 12"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2 className="text-xl font-bold mb-2">支付成功</h2>
            <p className="text-slate-400">您的BZ币已充值成功</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
