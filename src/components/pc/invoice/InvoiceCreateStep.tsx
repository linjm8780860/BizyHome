'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef, memo } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Loader2 } from 'lucide-react';
import InvoiceStepIndicator from '@/components/pc/invoice/InvoiceStepIndicator';
import InvoiceNoticePanel from '@/components/pc/invoice/InvoiceNoticePanel';
import { fetchFapiaoOrders, fetchFapiaoInvAmount } from '@/services/invoiceService';
import { useInvoiceStore } from '@/store/invoiceStore';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { InvoiceDateRangePicker } from '@/components/ui/invoice-date-range-picker';
import {
  InvoiceMonthRangePicker,
  type MonthRange,
} from '@/components/ui/invoice-month-range-picker';
import { DateRange } from 'react-day-picker';
import type { FapiaoOrder } from '@/types/invoice';
import {
  fenToYuan,
  dateToStartTimestamp,
  dateToEndTimestamp,
  dateToYearMonth,
  EARLIEST_INVOICE_DATE,
  hasRealNameCompletedForInvoice,
  incrementMonth,
} from '@/constants/invoice';
import { useUserStore } from '@/store/userStore';

const EARLIEST_MONTH = dateToYearMonth(EARLIEST_INVOICE_DATE);
const getCurrentMonth = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const defaultAmountMonthRange = (): MonthRange => ({
  startMonth: EARLIEST_MONTH,
  endMonth: getCurrentMonth(),
});

function orderListPersistToDateRange(
  p: { fromYmd: string; toYmd: string } | null
): DateRange | undefined {
  if (p === null) return undefined;
  const parseYmd = (ymd: string) => {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  return { from: parseYmd(p.fromYmd), to: parseYmd(p.toYmd) };
}

// ====== 渠道图标（实付金额前缀） ======
function PaymentChannelIcon({ platform }: { platform: string }) {
  if (platform === 'wechat') {
    return (
      <svg className="w-[14px] h-[14px] mr-[6px] shrink-0" viewBox="0 0 24 24" aria-hidden>
        <path
          fill="#00C800"
          d="M12 3C6.656 3 2 6.643 2 11.5c0 2.798 1.577 5.223 3.906 6.744c.174.383.143.852.115 1.293c-.01.16-.021.316-.021.463a1 1 0 0 0 1 1c1.25 0 2.071-.411 2.639-.81c.197-.14.357-.272.45-.345q.93.154 1.911.155c5.344 0 10-3.643 10-8.5a7.43 7.43 0 0 0-.96-3.658l-.003.002l-11 7a1 1 0 0 1-1.405-.348l-2-3.5a1 1 0 0 1 1.383-1.353l1.58.947a1 1 0 0 0 .944.046l9.297-4.427C17.974 4.228 15.103 3 12 3"
        />
      </svg>
    );
  }
  return (
    <svg className="w-[14px] h-[14px] mr-[6px] shrink-0" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#00A0E9"
        d="M24 0C37.2548 0 48 10.7452 48 24C48 37.2548 37.2548 48 24 48C10.7452 48 0 37.2548 0 24C0 10.7452 10.7452 0 24 0ZM24 4.36364C13.1551 4.36364 4.36364 13.1551 4.36364 24C4.36364 34.8449 13.1551 43.6364 24 43.6364C30.7379 43.6364 36.6832 40.2427 40.2199 35.0715C38.7865 34.647 36.4967 33.9121 33.537 32.6689C32.3002 32.1494 30.4531 31.3299 27.9958 30.2104C25.0556 33.1735 20.769 36 16.1742 36C12.9855 35.9844 7.63636 34.3728 7.63636 29.3458C7.63636 24.3188 12.5923 23.1225 15.8076 23.1225C17.7535 23.1225 21.1973 24.1964 26.1389 26.3443L26.2149 26.3741C27.5413 24.7514 28.4513 22.867 28.9459 20.7208L29.0455 20.2571L20.3944 20.2571C19.0841 20.257 17.6773 20.2569 16.1742 20.2568V17.9371L22.032 17.9367V15.0371L13.8306 15.0375V13.2977L22.032 13.2971L22.033 9.81818H26.72L26.7196 13.2971L36.0941 13.2977V15.0375L26.7196 15.0371V17.9367L34.2059 17.9371C34.0959 18.661 33.9722 19.3186 33.8347 19.91L33.7506 20.2568C33.4061 21.5023 32.6313 23.3162 31.4262 25.6986C31.1062 26.3312 30.6437 27.0626 30.0599 27.838C31.904 28.5215 33.771 29.1844 35.6605 29.8275C38.1068 30.6601 40.2216 31.3339 42.005 31.8487C43.0543 29.445 43.6364 26.7905 43.6364 24C43.6364 13.1551 34.8449 4.36364 24 4.36364ZM10.3154 28.5436C10.3154 31.7418 17.0047 33.0159 22.4246 29.6497C23.0347 29.2707 23.6048 28.8664 24.1348 28.4369L24.1166 28.4286L23.69 28.1665C20.308 26.1089 17.6806 24.9932 15.8076 24.8194C14.0892 24.66 10.3154 25.3455 10.3154 28.5436ZM29.0455 20.2568L29.0455 20.2571L31.2536 20.2574L29.0455 20.2568Z"
      />
    </svg>
  );
}

// ====== 订单行 ======
const OrderRow = memo(function OrderRow({
  order,
  selected,
  isLast,
  onToggle,
}: {
  order: FapiaoOrder;
  selected: boolean;
  isLast: boolean;
  onToggle: (order: FapiaoOrder) => void;
}) {
  return (
    <div
      onClick={() => onToggle(order)}
      className={`w-full h-[48px] flex flex-row items-center transition-colors hover:bg-slate-800 cursor-pointer ${
        !isLast ? 'border-b border-[rgba(51,65,85,1)]' : ''
      }`}
    >
      <div className="w-[28%] min-w-[200px] pl-[24px] flex items-center pr-4 shrink-0">
        <input
          type="checkbox"
          checked={selected}
          readOnly
          className="w-[15px] h-[15px] rounded-[3px] border-[rgba(226,232,240,1)] bg-transparent cursor-pointer accent-[#6E29F6]"
        />
        <span className="ml-[6px] font-['Inter'] text-[14px] text-[rgba(226,232,240,1)] font-medium truncate">
          {order.order_no}
        </span>
      </div>
      <div className="w-[14%] min-w-[100px] pl-[16px] font-['Inter'] text-[14px] text-[rgba(226,232,240,1)] text-opacity-90 shrink-0">
        {order.product_type === 'user_level' ? '会员' : order.product_type}
      </div>
      <div className="w-[17%] min-w-[120px] pl-[16px] font-['Inter'] text-[14px] text-[rgba(226,232,240,1)] text-opacity-90 shrink-0">
        {order.product_name}
      </div>
      <div className="w-[15%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] opacity-84 shrink-0">
        ¥{fenToYuan(order.price)}
      </div>
      <div className="w-[15%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] opacity-84 shrink-0 flex items-center">
        <PaymentChannelIcon platform={order.platform} />¥{fenToYuan(order.amount)}
      </div>
      <div className="flex-1 min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] opacity-84">
        ¥{fenToYuan(order.fapiao_issuable_amount)}
      </div>
    </div>
  );
});

// ====== 主组件 ======
export default function InvoiceCreateStep() {
  const {
    invoiceType,
    setInvoiceType,
    selectedOrders,
    toggleOrder,
    toggleSelectAllOrdersOnPage,
    amountInput,
    setAmountInput,
    startMonth,
    endMonth,
    setStartMonth,
    setEndMonth,
    issuableAmount,
    setIssuableAmount,
    setStep,
    resetFlow,
    orderListProductTypeFilter,
    orderListCurrentPage,
    orderListDateRangePersist,
    amountMonthRange,
    setOrderListProductTypeFilter,
    setOrderListCurrentPage,
    setOrderListDateRange,
    setAmountMonthRange,
  } = useInvoiceStore();

  const orderDateRange = useMemo(
    () => orderListPersistToDateRange(orderListDateRangePersist),
    [orderListDateRangePersist]
  );

  const orderListDateRangeKey = useMemo(
    () =>
      orderListDateRangePersist === null
        ? 'none'
        : `${orderListDateRangePersist.fromYmd}|${orderListDateRangePersist.toYmd}`,
    [orderListDateRangePersist]
  );

  const amountMonthRangeUi = amountMonthRange === null ? undefined : amountMonthRange;

  const [orders, setOrders] = useState<FapiaoOrder[]>([]);
  const [totalPagesOrder, setTotalPagesOrder] = useState(1);

  const [loadingOrders, setLoadingOrders] = useState(false);
  /** POST /fapiao/orders 返回的 order_issuable_amount（分），当前筛选下订单类型总剩余可开票 */
  const [orderIssuableTotalFen, setOrderIssuableTotalFen] = useState(0);
  const [amountLoading, setAmountLoading] = useState(false);
  const [amountError, setAmountError] = useState('');

  const headerSelectAllRef = useRef<HTMLInputElement>(null);
  const allPageOrdersSelected = useMemo(
    () => orders.length > 0 && orders.every(o => selectedOrders.has(o.id)),
    [orders, selectedOrders]
  );
  const somePageOrdersSelected = useMemo(
    () => orders.some(o => selectedOrders.has(o.id)) && !allPageOrdersSelected,
    [orders, selectedOrders, allPageOrdersSelected]
  );

  useEffect(() => {
    const el = headerSelectAllRef.current;
    if (el) {
      el.indeterminate = somePageOrdersSelected;
    }
  }, [somePageOrdersSelected, orders]);

  const metadata = useUserStore(s => s.metadata);
  const hasRealName = hasRealNameCompletedForInvoice(metadata);

  // 加载订单列表
  useEffect(() => {
    if (invoiceType !== 'by_order') return;
    const load = async () => {
      try {
        setLoadingOrders(true);
        const params: Record<string, any> = {
          page: orderListCurrentPage,
          pageSize: 7,
        };
        if (orderListProductTypeFilter) params.product_type = orderListProductTypeFilter;
        const p = useInvoiceStore.getState().orderListDateRangePersist;
        const dr = orderListPersistToDateRange(p);
        if (dr?.from) params.start_time = dateToStartTimestamp(dr.from);
        if (dr?.to) params.end_time = dateToEndTimestamp(dr.to);

        const res = await fetchFapiaoOrders(params);
        setOrders(res.list || []);
        setOrderIssuableTotalFen(res.order_issuable_amount ?? 0);
        const total = res.total || 0;
        setTotalPagesOrder(Math.max(1, Math.ceil(total / 7)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingOrders(false);
      }
    };
    load();
  }, [invoiceType, orderListCurrentPage, orderListProductTypeFilter, orderListDateRangeKey]);

  const handleAmountMonthRangeChange = useCallback(
    (mr: MonthRange | undefined) => {
      if (mr == null) {
        setAmountMonthRange(undefined);
        return;
      }
      setAmountMonthRange(mr);
    },
    [setAmountMonthRange]
  );

  const loadIssuableAmount = useCallback(async () => {
    const { startMonth: storeStart, endMonth: storeEnd } = useInvoiceStore.getState();
    const mr = amountMonthRange === null ? undefined : amountMonthRange;
    const range = mr ?? defaultAmountMonthRange();
    const sMonth = range.startMonth || storeStart;
    const eMonth = range.endMonth || storeEnd;
    if (!sMonth || !eMonth) return;

    setAmountLoading(true);
    setAmountError('');
    try {
      setStartMonth(sMonth);
      setEndMonth(eMonth);

      const apiEndMonth = incrementMonth(eMonth);
      const res = await fetchFapiaoInvAmount({
        start_month: sMonth,
        end_month: apiEndMonth,
      });
      setIssuableAmount(res.fapiao_issuable_amount || 0);
    } catch (err: any) {
      if (err?.message?.includes('409')) {
        setAmountError('您有发票正在处理中，请稍后再试');
      } else {
        console.error(err);
      }
    } finally {
      setAmountLoading(false);
    }
  }, [amountMonthRange, setIssuableAmount, setStartMonth, setEndMonth]);

  useEffect(() => {
    if (invoiceType !== 'by_amount') return;
    loadIssuableAmount();
  }, [invoiceType, loadIssuableAmount]);

  // 月份变更时清空金额输入
  useEffect(() => {
    setAmountInput('');
  }, [startMonth, endMonth, setAmountInput]);

  // 计算选中统计
  const selectedCount = selectedOrders.size;
  const selectedTotalAmount = (() => {
    let total = 0;
    selectedOrders.forEach(o => {
      total += o.fapiao_issuable_amount;
    });
    return total;
  })();

  // 是否可下一步
  const canProceedOrder = selectedCount > 0;
  const amountVal = parseFloat(amountInput);
  const canProceedAmount = !isNaN(amountVal) && amountVal > 0 && amountVal <= issuableAmount / 100;

  const handleAmountBlur = useCallback(() => {
    const val = parseFloat(amountInput);
    if (isNaN(val) || val <= 0) return;
    if (val > issuableAmount / 100) {
      setAmountInput((issuableAmount / 100).toFixed(2));
    }
  }, [amountInput, issuableAmount, setAmountInput]);

  const handleNext = useCallback(() => {
    setStep(2);
  }, [setStep]);

  const handleCancel = useCallback(() => {
    resetFlow();
  }, [resetFlow]);

  const handleOpenTitleManage = useCallback(() => {
    useInvoiceStore.getState().setReturnStepAfterTitleEdit(1);
    setStep(4);
  }, [setStep]);

  return (
    <div className="w-full h-full flex justify-center items-stretch px-[24px] relative overflow-y-auto box-border">
      {/* Background decoration reused */}
      <img
        src="/images/invoice/dashboard-bg.png"
        alt=""
        className="fixed top-0 left-[200px] h-screen pointer-events-none opacity-50 z-0"
      />

      <div className="w-full min-h-[680px] rounded-[8px] box-border shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] bg-[rgba(2,_6,_23,_1)] flex flex-col justify-start items-start p-[20px_20px_20px_20px] relative z-10">
        {/* Title */}
        <div className="w-full h-[49px] box-border flex flex-row flex-nowrap justify-start items-center pt-[16px] mb-[10px]">
          <div className="font-['PingFang_SC'] text-[20px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[24px] font-semibold flex items-center">
            开具发票
          </div>
        </div>

        <div className="w-full flex-1 rounded-[16px] box-border flex flex-col justify-start items-start">
          {/* Top Info Notice */}
          <InvoiceNoticePanel onManageTitle={handleOpenTitleManage} />

          <div className="w-full flex-1 flex flex-col mt-[16px] min-h-0">
            {/* Step Indicator */}
            <InvoiceStepIndicator currentStep={1} />

            {/* Tabs & Filters */}
            <div className="w-full flex flex-row justify-between items-center mb-[16px]">
              {/* Tabs */}
              <div className="bg-[#020617] p-1 rounded-lg flex border border-slate-800">
                <button
                  onClick={() => setInvoiceType('by_order')}
                  className={`px-6 py-1 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                    invoiceType === 'by_order'
                      ? 'bg-violet-600 text-white shadow-sm font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  可开票订单
                </button>
                <button
                  onClick={() => setInvoiceType('by_amount')}
                  className={`px-6 py-1 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                    invoiceType === 'by_amount'
                      ? 'bg-violet-600 text-white shadow-sm font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  自定义金额开具
                </button>
              </div>

              {/* Filters */}
              {invoiceType === 'by_order' ? (
                <div className="flex flex-row items-center">
                  <Select
                    value={orderListProductTypeFilter || 'all'}
                    onValueChange={v => {
                      setOrderListProductTypeFilter(v === 'all' ? '' : v);
                    }}
                    onOpenChange={open => {
                      if (open) {
                        setTimeout(() => {
                          document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                          document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                        }, 0);
                      }
                    }}
                  >
                    <SelectTrigger className="w-[100px] h-[30px] rounded-[5px] border-[#334155] border-[0.50px] bg-transparent text-[#F1F5F9] text-[12px] hover:bg-slate-800 focus:ring-0 focus:ring-offset-0 cursor-pointer">
                      <SelectValue placeholder="全部" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-[#334155] !text-[#F1F5F9] z-50">
                      <SelectItem
                        value="all"
                        className="focus:bg-slate-700 focus:text-[#F1F5F9] cursor-pointer"
                      >
                        全部
                      </SelectItem>
                      <SelectItem
                        value="user_level"
                        className="focus:bg-slate-700 focus:text-[#F1F5F9] cursor-pointer"
                      >
                        会员
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="ml-[16px] h-[30px] flex items-center">
                    <InvoiceDateRangePicker
                      date={orderDateRange}
                      onDateChange={dr => {
                        setOrderListDateRange(dr);
                      }}
                      className="h-[30px] rounded-[5px] border-[#334155] border-[0.50px] bg-transparent hover:bg-slate-800 text-[#F1F5F9] text-[12px] px-3 gap-2 cursor-pointer"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-row items-center">
                  <button
                    onClick={loadIssuableAmount}
                    disabled={amountLoading}
                    className="h-[30px] px-[12px] mr-4 rounded-[5px] border-[0.5px] border-[#334155]  flex items-center transition-colors hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <span className="font-['PingFang_SC'] text-[12px] text-[#F1F5F9] mr-[10px]">
                      刷新
                    </span>
                    <RefreshCw
                      className={`w-[12.8px] h-[12.8px] text-[#F1F5F9] ${amountLoading ? 'animate-spin' : ''}`}
                    />
                  </button>

                  <div className="h-[30px] flex items-center">
                    <InvoiceMonthRangePicker
                      value={amountMonthRangeUi}
                      onChange={handleAmountMonthRangeChange}
                      minMonth={EARLIEST_MONTH}
                      maxMonth={getCurrentMonth()}
                      className="h-[30px] rounded-[5px] border-[#334155] border-[0.50px] bg-transparent hover:bg-slate-800 text-[#F1F5F9] text-[12px] px-3 gap-2 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Main Content Area */}
            {invoiceType === 'by_order' ? (
              <div className="w-full flex flex-col flex-1 mt-[16px] overflow-hidden min-h-0">
                <div className="w-full rounded-[8px] border-[rgba(51,65,85,1)] border box-border flex flex-col flex-1 min-h-0">
                  {/* Header */}
                  <div className="w-full h-[52px] rounded-t-[8px] bg-[#0F172A] flex flex-row items-center">
                    <div
                      className={`w-[28%] min-w-[200px] pl-[24px] flex items-center pr-4 shrink-0 ${
                        orders.length > 0
                          ? 'cursor-pointer select-none hover:bg-slate-800/50'
                          : 'cursor-default opacity-60'
                      }`}
                      role={orders.length > 0 ? 'button' : undefined}
                      tabIndex={orders.length > 0 ? 0 : undefined}
                      onClick={() => {
                        if (orders.length > 0) toggleSelectAllOrdersOnPage(orders);
                      }}
                      onKeyDown={e => {
                        if (orders.length > 0 && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          toggleSelectAllOrdersOnPage(orders);
                        }
                      }}
                    >
                      <input
                        ref={headerSelectAllRef}
                        type="checkbox"
                        checked={allPageOrdersSelected}
                        readOnly
                        tabIndex={-1}
                        className="w-[15px] h-[15px] rounded-[3px] border-[rgba(226,232,240,1)] bg-transparent accent-[#6E29F6] shrink-0 pointer-events-none"
                      />
                      <span className="ml-[6px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                        订单编号
                      </span>
                    </div>
                    <div className="w-[14%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] shrink-0">
                      商品类型
                    </div>
                    <div className="w-[17%] min-w-[120px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] shrink-0">
                      商品名称
                    </div>
                    <div className="w-[15%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] shrink-0">
                      商品价格
                    </div>
                    <div className="w-[15%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] shrink-0">
                      实付金额
                    </div>
                    <div className="flex-1 min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                      剩余可开票金额
                    </div>
                  </div>

                  {/* Body */}
                  <div className="w-full flex-col flex bg-[rgba(2,6,23,0.5)] flex-1 min-h-[240px] relative overflow-y-auto">
                    {loadingOrders ? (
                      <div className="absolute inset-0 flex justify-center items-center bg-[rgba(2,6,23,0.3)] z-20">
                        <Loader2 className="w-8 h-8 text-[#6E29F6] animate-spin" />
                      </div>
                    ) : null}
                    {orders.length > 0 ? (
                      orders.map((order, index) => (
                        <OrderRow
                          key={order.id}
                          order={order}
                          selected={selectedOrders.has(order.id)}
                          isLast={index === orders.length - 1}
                          onToggle={toggleOrder}
                        />
                      ))
                    ) : !loadingOrders ? (
                      <div className="w-full flex-1 flex justify-center items-center font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                        暂无可开票订单
                      </div>
                    ) : (
                      <div className="w-full flex-1" />
                    )}
                  </div>
                </div>

                {/* Bottom Bar */}
                <div className="w-full mt-[16px] flex flex-col items-stretch gap-[8px]">
                  <div className="w-full flex justify-between items-end">
                    <div className="flex justify-start items-center">
                      <ChevronLeft
                        className={`w-[24px] h-[24px] ${orderListCurrentPage > 1 ? 'text-white cursor-pointer hover:text-slate-300' : 'text-slate-600 cursor-not-allowed'}`}
                        onClick={() =>
                          orderListCurrentPage > 1 &&
                          setOrderListCurrentPage(orderListCurrentPage - 1)
                        }
                      />
                      <div className="mx-[6px] font-['Inter'] text-[14px] text-[rgba(241,245,249,1)]">
                        <span className="text-white">{orderListCurrentPage} </span>/{' '}
                        {totalPagesOrder}
                      </div>
                      <ChevronRight
                        className={`w-[24px] h-[24px] ${orderListCurrentPage < totalPagesOrder ? 'text-white cursor-pointer hover:text-slate-300' : 'text-slate-600 cursor-not-allowed'}`}
                        onClick={() =>
                          orderListCurrentPage < totalPagesOrder &&
                          setOrderListCurrentPage(orderListCurrentPage + 1)
                        }
                      />
                    </div>

                    <div className="flex items-center">
                      <TooltipProvider delayDuration={200}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex">
                              <button
                                onClick={handleNext}
                                disabled={!canProceedOrder || !hasRealName}
                                className="h-[28.6px] px-6 rounded-[7.7px] bg-[#6E29F6] flex items-center justify-center cursor-pointer hover:bg-[#8349fa] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <span className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
                                  下一步
                                </span>
                              </button>
                            </span>
                          </TooltipTrigger>
                          {(!canProceedOrder || !hasRealName) && (
                            <TooltipContent
                              side="top"
                              className="p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50"
                            >
                              <span className="text-[12px] text-[rgba(203,213,225,1)] whitespace-nowrap">
                                {!hasRealName ? (
                                  <>
                                    您还未完成实名认证，认证后可开具发票
                                    <span
                                      role="link"
                                      tabIndex={0}
                                      onClick={() => {
                                        window.location.href = '/account/authentication';
                                      }}
                                      className="text-[#6E29F6] cursor-pointer hover:underline ml-1"
                                    >
                                      立即认证
                                    </span>
                                  </>
                                ) : (
                                  '请勾选订单'
                                )}
                              </span>
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>
                      <button
                        onClick={handleCancel}
                        className="h-[28.6px] px-6 ml-[8px] rounded-[6.6px] border border-slate-700 bg-transparent flex items-center justify-center cursor-pointer hover:bg-slate-800 transition-colors"
                      >
                        <span className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] font-medium">
                          取消
                        </span>
                      </button>

                      <div className="ml-[24px] flex items-end">
                        <span className="font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] pb-1">
                          已选择 {selectedCount} 个订单，累计可开票金额
                        </span>
                        <span className="ml-[9px] font-['PingFang_SC'] text-[32px] text-[rgba(255,187,92,1)] font-medium leading-none leading-[100%] pb-1">
                          ¥{fenToYuan(selectedTotalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="w-full flex flex-row flex-nowrap justify-end items-center">
                    <span className="font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(219,78,102,1)] leading-[20px] font-normal">
                      已选择 {selectedCount} 个订单 ¥{fenToYuan(selectedTotalAmount)}/
                      {fenToYuan(orderIssuableTotalFen)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col flex-1 mt-[16px] min-h-0">
                <div className="w-full box-border flex flex-col flex-1 min-h-0 justify-start items-start">
                  <div className="w-full rounded-[8px] border-[rgba(51,65,85,1)] border-solid border box-border flex flex-col flex-1 min-h-0 justify-start items-start">
                    <div className="w-full flex flex-col flex-1 min-h-0 justify-start items-center">
                      {/* Header */}
                      <div className="w-full h-[52px] rounded-t-[8px] bg-[#0F172A] flex flex-row flex-nowrap justify-start items-start">
                        <div className="w-full h-[52px] flex justify-start items-center">
                          <div className="w-[33%] h-[52px] box-border flex flex-row flex-nowrap justify-start items-center pr-[16px] pl-[35px]">
                            <div className="font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(203,213,225,1)] leading-[20px] font-normal">
                              商品名称
                            </div>
                          </div>
                          <div className="w-[33%] h-[52px] box-border flex justify-start items-center">
                            <div className="ml-[16px] font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(203,213,225,1)] leading-[20px] font-normal flex-shrink-0">
                              可开票金额
                            </div>
                          </div>
                          <div className="flex-1 h-[52px] box-border flex justify-start items-center">
                            <div className="ml-[16px] font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(203,213,225,1)] leading-[20px] font-normal flex-shrink-0">
                              本次申请开具金额
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Body */}
                      <div className="w-full rounded-b-[8px] border-[rgba(51,65,85,1)] border-solid border-[1px_1px_0px_1px] box-border flex flex-col flex-1 min-h-[240px] justify-start items-start bg-[rgba(2,6,23,0.5)]">
                        <div className="w-full h-[52px] box-border flex flex-row flex-nowrap justify-start items-center">
                          <div className="w-full h-[48px] flex justify-start items-center">
                            <div className="w-[33%] h-[48px] box-border flex flex-row flex-nowrap justify-start items-center pr-[16px] pl-[35px]">
                              <div className="font-['Inter'] text-[14px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[20px] font-medium">
                                软件服务费
                              </div>
                            </div>
                            <div className="w-[33%] h-[48px] box-border flex flex-col flex-nowrap justify-start items-start">
                              <div className="w-full h-[48px] opacity-[0.84] box-border flex justify-start items-center">
                                <div className="ml-[16px] font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[20px] font-normal flex-shrink-0">
                                  {amountLoading ? (
                                    '加载中...'
                                  ) : amountError ? (
                                    <span className="text-[rgba(219,78,102,1)]">{amountError}</span>
                                  ) : (
                                    `¥${fenToYuan(issuableAmount)}`
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex-1 h-[48px] box-border flex flex-row flex-nowrap justify-start items-center pl-[17px]">
                              <div className="w-[160px] h-[30px] flex justify-start items-center">
                                <div className="font-['PingFang_SC'] text-[16px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[20px] font-normal flex-shrink-0">
                                  ¥
                                </div>
                                <div className="w-[110px] h-[30px] rounded-[3px] border-[rgba(100,116,139,1)] border-solid border-[1.10px] box-border flex flex-row flex-nowrap justify-center items-center ml-[7px]">
                                  <input
                                    type="text"
                                    className="w-full h-full bg-transparent outline-none text-center font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] font-normal placeholder:text-[rgba(226,232,240,0.5)]"
                                    placeholder="输入金额"
                                    value={amountInput}
                                    onChange={e => {
                                      const v = e.target.value;
                                      if (/^\d*\.?\d{0,2}$/.test(v) || v === '') {
                                        setAmountInput(v);
                                      }
                                    }}
                                    onBlur={handleAmountBlur}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Bar for Amount */}
                <div className="w-full mt-[16px] box-border flex flex-row flex-nowrap justify-between items-end">
                  <div className="flex justify-start items-center">
                    <ChevronLeft className="w-[24px] h-[24px] text-slate-600 cursor-not-allowed" />
                    <div className="mx-[6px] font-['Inter'] text-[14px] text-[rgba(241,245,249,1)]">
                      <span className="text-white">1 </span>/ 1
                    </div>
                    <ChevronRight className="w-[24px] h-[24px] text-slate-600 cursor-not-allowed" />
                  </div>

                  <div className="flex justify-start items-start h-[36.3px]">
                    <TooltipProvider delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex">
                            <button
                              onClick={handleNext}
                              disabled={!canProceedAmount || !hasRealName}
                              className="w-[80.3px] h-[28.6px] rounded-[7.7px] border-[1.1px] border-[rgba(110,41,246,1)] bg-[rgba(110,41,246,1)] flex items-center justify-center mt-[7.7px] transition-colors hover:bg-[#8349fa] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
                                下一步
                              </span>
                            </button>
                          </span>
                        </TooltipTrigger>
                        {(!canProceedAmount || !hasRealName) && (
                          <TooltipContent
                            side="top"
                            className="p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50"
                          >
                            <span className="text-[12px] text-[rgba(203,213,225,1)] whitespace-nowrap">
                              {!hasRealName ? (
                                <>
                                  您还未完成实名认证，认证后可开具发票
                                  <span
                                    role="link"
                                    tabIndex={0}
                                    onClick={() => {
                                      window.location.href = '/account/authentication';
                                    }}
                                    className="text-[#6E29F6] cursor-pointer hover:underline ml-1"
                                  >
                                    立即认证
                                  </span>
                                </>
                              ) : (
                                '请输入本次申请开具金额'
                              )}
                            </span>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                    <button
                      onClick={handleCancel}
                      className="w-[69.3px] h-[28.6px] rounded-[6.6px] border-[1.1px] border-[rgba(51,65,85,1)] box-border flex items-center justify-center mt-[7.7px] ml-[8.15px] transition-colors hover:bg-slate-800"
                    >
                      <span className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] font-medium">
                        取消
                      </span>
                    </button>

                    <div className="mt-[12px] ml-[24.7px] font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[20px] font-normal flex-shrink-0">
                      开具金额
                    </div>
                    <div className="ml-[9px] font-['PingFang_SC'] text-[32px] whitespace-nowrap text-[rgba(255,187,92,1)] leading-[100%] font-medium flex-shrink-0">
                      ¥{amountInput ? parseFloat(amountInput).toFixed(2) : '0.00'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
