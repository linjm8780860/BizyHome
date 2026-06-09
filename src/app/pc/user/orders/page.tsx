'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { formatCoinAmount } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import QrCodeDisplay from '@/components/common/QrCodeDisplay';
import { usePaymentStatus } from '@/hooks/use-payment-status';
import { eventManager } from '@/lib/eventManager';
import { vConfirm } from '@/components/vConfirm';

interface OrderData {
  order_no: string;
  product_name: string;
  created_at: string;
  amount: number;
  platform: string;
  status: string;
  expire_at?: string;
  product_id?: string;
  product_type?: 'user_level' | 'coin';
}

interface PayListData {
  total: number;
  list: OrderData[];
}

// 订单状态选项
const orderOptions = [
  { value: 'all', label: '全部', color: '' },
  { value: 'success', label: '支付成功', color: '#16A34A' },
  { value: 'not_pay', label: '未支付', color: '#F59E0B' },
  { value: 'refund', label: '退款中', color: '#3B82F6' },
  { value: 'refund_processing', label: '退款处理中', color: '#F59E0B' },
  { value: 'refund_success', label: '退款成功', color: '#16A34A' },
  { value: 'refund_closed', label: '退款关闭', color: '#16A34A' },
  { value: 'refund_abnormal', label: '退款异常', color: '#EF4444' },
];

export default function OrdersPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentOrder, setCurrentOrder] = useState<OrderData | null>(null);
  const currentOrderRef = React.useRef<OrderData | null>(null);
  const pageSize = 10;
  const { toast } = useToast();

  // 支付记录数据状态
  const [payList, setPayList] = useState<PayListData>({ total: 0, list: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // 支付相关状态
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState<string | null>(null); // 记录正在取消的订单号

  // 使用支付状态Hook
  const payment = usePaymentStatus({
    onSuccess: () => {
      // 支付成功后刷新订单列表
      fetchPaymentHistory();
      // 通知用户信息更新(如果需要更新用户余额等信息)
      eventManager.emit('user:update', {
        skipWalletDialog: currentOrderRef.current?.product_type === 'user_level',
      });
    },
    onFailed: () => {
      toast({
        title: '支付失败',
        description: '请重新发起支付',
        variant: 'destructive',
        duration: 1000,
      });
    },
  });

  // 获取支付记录
  const fetchPaymentHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let url = `/y/v1/pay/page?current=${currentPage}&page_size=${pageSize}`;
      if (statusFilter && statusFilter !== 'all') {
        url += `&status=${statusFilter}`;
      }

      const response = await clientFetch(url, {
        method: 'GET',
      });

      if (response?.data) {
        const data = response.data;
        const { list, total } = data;
        const filterList = (list || []).filter((item: OrderData) => item.platform !== 'share_code');

        // 更健壮的总数获取
        const apiTotal =
          typeof total === 'number'
            ? total
            : typeof data.total_count === 'number'
              ? data.total_count
              : typeof data.count === 'number'
                ? data.count
                : total
                  ? Number(total)
                  : 0;

        const totalCount = apiTotal || filterList.length || 0;
        setPayList({ total: totalCount, list: filterList || [] });

        // 如果后端返回了 page_size，更新它（可选，但这里我们固定使用组件定义的 pageSize 以保持一致）
      } else {
        throw new Error('获取充值记录失败');
      }
    } catch (err) {
      console.error('获取充值记录出错:', err);
      setError(err instanceof Error ? err : new Error('获取充值记录失败'));
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, pageSize]);

  // 计算总页数
  const pageCount = Math.ceil(payList.total / pageSize);

  // 处理筛选状态变更
  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  // 处理分页变更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 复制订单号
  const copyOrderNo = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: '订单号已复制',
      duration: 1000,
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

  // 获取支付二维码
  const handleGetPaymentCode = async (orderNo: string) => {
    try {
      payment.closePaymentDialog();
      setPaymentLoading(true);
      const response = await clientFetch(`/y/v1/pay/orders/${orderNo}`, {
        method: 'GET',
      });

      if (response?.data?.url) {
        // 设置支付数据并显示二维码
        payment.setPaymentData({
          orderNo: orderNo,
          codeUrl: response.data.url,
          expireAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        });

        // 启动倒计时和状态检查
        payment.startCountdown(new Date(Date.now() + 15 * 60 * 1000).toISOString());
        payment.startStatusCheck(orderNo, {
          skipSuccessDialog: currentOrderRef.current?.product_type === 'user_level',
        });
        payment.setShowQrCode(true);
        return response.data;
      } else {
        throw new Error('获取支付二维码失败');
      }
    } catch (err) {
      console.error('获取支付二维码出错:', err);
    } finally {
      setPaymentLoading(false);
    }
  };

  const handlePayButtonClick = (order: OrderData) => {
    try {
      setCurrentOrder(order);
      currentOrderRef.current = order;

      if (order.status === 'not_pay' && !paymentLoading && cancelLoading === null) {
        handleGetPaymentCode(order.order_no);
      } else {
        toast({
          title: '订单状态错误',
          description: '只能对未支付的订单进行支付操作',
          variant: 'destructive',
          duration: 1000,
        });
      }
    } catch (error) {
      console.error('支付操作出错:', error);
    }
  };

  // 处理退单
  const handleCancelOrder = async (orderNo: string) => {
    try {
      payment.closePaymentDialog();
      setCancelLoading(orderNo);
      const result = await clientFetch(`/y/v1/pay/orders/${orderNo}`, {
        method: 'DELETE',
      });
      toast({
        title: '退单成功',
        description: '订单已取消',
        duration: 1000,
        className: 'bg-green-500/60 text-white border-green-600',
      });
      // 刷新订单列表
      fetchPaymentHistory();
      eventManager.emit('coupon:refresh');
      return result;
    } catch (err) {
      console.error('退单请求失败:', err);
      toast({
        title: '退单请求失败',
        description: '请稍后再试',
        variant: 'destructive',
        duration: 1000,
      });
    } finally {
      setCancelLoading(null);
    }
  };

  // 点击退单时先二次确认
  const onCancelClick = async (orderNo: string) => {
    const confirmed = await vConfirm('确认退单？退单将取消该订单且不可恢复', {
      confirmText: '退单',
      cancelText: '取消',
    });
    if (confirmed) {
      await handleCancelOrder(orderNo);
    }
  };

  // 刷新二维码
  const refreshQrCode = async () => {
    if (currentOrder?.product_id) {
      await payment.refreshQrCode(currentOrder.product_id);
    }
  };

  // 初始加载和依赖项变化时获取数据
  useEffect(() => {
    fetchPaymentHistory();
  }, [fetchPaymentHistory]);

  return (
    <div className="flex flex-col h-full bg-[#020617] p-5 overflow-hidden">
      <div className="bg-[#020617] rounded-xl border border-slate-800 flex flex-col h-full overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-800">
          <h2 className="text-2xl font-bold text-white">订单明细</h2>
        </div>
        {/* 主体内容 */}
        <div className="px-6 py-4 flex-1 flex flex-col min-h-0 relative">
          {/* 筛选条件 */}
          <div className="flex items-center mb-4 justify-between">
            <div className="flex items-center">
              <span className="text-sm text-slate-400 mr-4">订单状态</span>
              <div className="w-[180px]">
                <Select value={statusFilter} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-full bg-[#020617] border-slate-700 text-white focus:ring-violet-500">
                    <SelectValue placeholder="全部" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1e293b] border-slate-700 text-white">
                    {orderOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <a
              href="https://siliconflow.feishu.cn/share/base/form/shrcnGmFyULYIFmEPvmYZO46Zxd?from=navigation"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-violet-400 hover:text-violet-300 transition-all flex items-center"
            >
              <FileText className="w-4 h-4 mr-1" />
              申请开票
            </a>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 scrollbar-custom rounded-lg border border-slate-800">
            <table className="table-fixed w-full border-collapse text-sm">
              <TableHeader className="bg-[#1e293b] sticky top-0 z-10">
                <TableRow className="border-b border-slate-800 bg-[#1e293b]">
                  <TableHead className="text-slate-400 h-10 w-[260px]">订单编号</TableHead>
                  <TableHead className="text-slate-400 h-10 w-[140px]">商品名称</TableHead>
                  <TableHead className="text-slate-400 h-10 w-[200px]">创建时间</TableHead>
                  <TableHead className="text-slate-400 h-10 w-[160px]">交易金额</TableHead>
                  <TableHead className="text-slate-400 h-10 w-[120px]">订单状态</TableHead>
                  <TableHead className="text-slate-400 h-10 text-center w-[200px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-20">
                      <div className="flex justify-center items-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-500"></div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-20 text-red-400">
                      加载失败: {error.message || '请稍后重试'}
                    </TableCell>
                  </TableRow>
                ) : payList.list.length > 0 ? (
                  payList.list.map((item: OrderData) => {
                    const statusInfo = getStatusInfo(item.status);
                    return (
                      <TableRow
                        key={item.order_no}
                        className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors"
                      >
                        <TableCell className="py-3">
                          <div className="flex items-center text-white">
                            <div className="truncate max-w-[260px] mr-2" title={item.order_no}>
                              {item.order_no}
                            </div>
                            <button
                              onClick={() => copyOrderNo(item.order_no)}
                              className="text-slate-500 hover:text-white transition-colors"
                              title="复制订单号"
                            >
                              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                                <rect
                                  x="5"
                                  y="1"
                                  width="10"
                                  height="10"
                                  rx="1"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                />
                                <path
                                  d="M3 5H2C1.44772 5 1 5.44772 1 6V14C1 14.5523 1.44772 15 2 15H10C10.5523 15 11 14.5523 11 14V13"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                />
                              </svg>
                            </button>
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5 text-slate-300">{item.product_name}</TableCell>
                        <TableCell className="py-2.5 text-slate-400 text-sm">
                          {item.created_at}
                        </TableCell>
                        <TableCell className="py-2.5">
                          <div className="flex whitespace-nowrap items-center text-white">
                            {item.platform === 'wechat' ? (
                              <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                                <path
                                  fill="#00C800"
                                  d="M12 3C6.656 3 2 6.643 2 11.5c0 2.798 1.577 5.223 3.906 6.744c.174.383.143.852.115 1.293c-.01.16-.021.316-.021.463a1 1 0 0 0 1 1c1.25 0 2.071-.411 2.639-.81c.197-.14.357-.272.45-.345q.93.154 1.911.155c5.344 0 10-3.643 10-8.5a7.43 7.43 0 0 0-.96-3.658l-.003.002l-11 7a1 1 0 0 1-1.405-.348l-2-3.5a1 1 0 0 1 1.383-1.353l1.58.947a1 1 0 0 0 .944.046l9.297-4.427C17.974 4.228 15.103 3 12 3"
                                />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4 mr-2" viewBox="0 0 48 48">
                                <path
                                  fill="#00A0E9"
                                  d="M24 0C37.2548 0 48 10.7452 48 24C48 37.2548 37.2548 48 24 48C10.7452 48 0 37.2548 0 24C0 10.7452 10.7452 0 24 0ZM24 4.36364C13.1551 4.36364 4.36364 13.1551 4.36364 24C4.36364 34.8449 13.1551 43.6364 24 43.6364C30.7379 43.6364 36.6832 40.2427 40.2199 35.0715C38.7865 34.647 36.4967 33.9121 33.537 32.6689C32.3002 32.1494 30.4531 31.3299 27.9958 30.2104C25.0556 33.1735 20.769 36 16.1742 36C12.9855 35.9844 7.63636 34.3728 7.63636 29.3458C7.63636 24.3188 12.5923 23.1225 15.8076 23.1225C17.7535 23.1225 21.1973 24.1964 26.1389 26.3443L26.2149 26.3741C27.5413 24.7514 28.4513 22.867 28.9459 20.7208L29.0455 20.2571L20.3944 20.2571C19.0841 20.257 17.6773 20.2569 16.1742 20.2568V17.9371L22.032 17.9367V15.0371L13.8306 15.0375V13.2977L22.032 13.2971L22.033 9.81818H26.72L26.7196 13.2971L36.0941 13.2977V15.0375L26.7196 15.0371V17.9367L34.2059 17.9371C34.0959 18.661 33.9722 19.3186 33.8347 19.91L33.7506 20.2568C33.4061 21.5023 32.6313 23.3162 31.4262 25.6986C31.1062 26.3312 30.6437 27.0626 30.0599 27.838C31.904 28.5215 33.771 29.1844 35.6605 29.8275C38.1068 30.6601 40.2216 31.3339 42.005 31.8487C43.0543 29.445 43.6364 26.7905 43.6364 24C43.6364 13.1551 34.8449 4.36364 24 4.36364ZM10.3154 28.5436C10.3154 31.7418 17.0047 33.0159 22.4246 29.6497C23.0347 29.2707 23.6048 28.8664 24.1348 28.4369L24.1166 28.4286L23.69 28.1665C20.308 26.1089 17.6806 24.9932 15.8076 24.8194C14.0892 24.66 10.3154 25.3455 10.3154 28.5436ZM29.0455 20.2568L29.0455 20.2571L31.2536 20.2574L29.0455 20.2568Z"
                                />
                              </svg>
                            )}
                            ￥{formatCoinAmount(item.amount / 100)}
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <div className="flex items-center">
                            <div
                              className="w-2 h-2 rounded-full mr-2"
                              style={{ backgroundColor: statusInfo.color }}
                            ></div>
                            <span style={{ color: statusInfo.color }} className="text-sm">
                              {statusInfo.label}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5 text-center">
                          {item.status === 'not_pay' && (
                            <div className="flex justify-center gap-3">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-violet-400 border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-300 transition-all px-4"
                                onClick={() => handlePayButtonClick(item)}
                                disabled={paymentLoading}
                              >
                                {paymentLoading && currentOrder?.order_no === item.order_no ? (
                                  <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-current rounded-full"></div>
                                ) : (
                                  '支付'
                                )}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-red-400 border-red-500/50 hover:bg-red-500/10 hover:text-red-300 transition-all px-4"
                                onClick={() => onCancelClick(item.order_no)}
                                disabled={cancelLoading === item.order_no}
                              >
                                {cancelLoading === item.order_no ? '处理中...' : '退单'}
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-20 text-slate-500">
                      暂无订单记录
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </table>
          </div>

          {/* 分页 */}
          <div className="flex items-center justify-center h-16 shrink-0">
            {pageCount > 1 && (
              <div className="flex items-center space-x-6">
                <button
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <span className="text-white text-lg font-medium">
                  {currentPage} / {pageCount}
                </span>
                <button
                  onClick={() => handlePageChange(Math.min(pageCount, currentPage + 1))}
                  disabled={currentPage === pageCount}
                  className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>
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
        <DialogContent className="sm:max-w-[400px] bg-[#020617] border-slate-800 p-0 overflow-hidden">
          <div className="p-8">
            <DialogTitle className="text-2xl font-bold mb-6 text-center text-white">
              {currentOrder?.product_type === 'user_level' ? currentOrder.product_name : '微信支付'}
            </DialogTitle>
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-2xl mb-6 relative">
                {payment.paymentData?.codeUrl && (
                  <QrCodeDisplay
                    codeUrl={payment.paymentData.codeUrl}
                    loading={payment.loading}
                    size={240}
                  />
                )}
                {payment.expiryTimestamp <= 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-2xl">
                    <button
                      onClick={refreshQrCode}
                      className="p-4 rounded-full mb-3 bg-violet-600 hover:bg-violet-700 transition-colors shadow-lg"
                      disabled={payment.loading}
                    >
                      {payment.loading ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          fill="white"
                        >
                          <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
                        </svg>
                      )}
                    </button>
                    <p className="text-white text-sm font-medium">二维码已过期，点击刷新</p>
                  </div>
                )}
              </div>
              <p className="text-slate-300 text-sm mb-2 text-center">请使用微信扫一扫完成支付</p>
              <p className="text-slate-500 text-xs text-center">
                二维码有效期:{' '}
                <span className="text-violet-400 font-mono">{payment.remainingTime}</span>
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 支付结果弹窗 */}
      <Dialog open={payment.showResult} onOpenChange={payment.setShowResult}>
        <DialogContent className="sm:max-w-[400px] bg-[#020617] border-slate-800 p-8">
          <DialogTitle className="sr-only">支付结果</DialogTitle>
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mb-6">
              <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M20 6L9 17L4 12"
                  stroke="#10B981"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-3 text-white">支付成功</h2>
            <p className="text-slate-400 text-center">
              {currentOrder?.product_type === 'user_level' ? '会员购买成功' : '您的BZ币已充值成功'}
            </p>
            <Button
              className="mt-8 w-full bg-violet-600 hover:bg-violet-700 text-white h-11 rounded-lg font-medium"
              onClick={() => payment.setShowResult(false)}
            >
              我知道了
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
