import { create } from 'zustand';
import type { DateRange } from 'react-day-picker';
import { eventManager } from '@/lib/eventManager';
import type { FapiaoOrder, FapiaoTitle, FapiaoType } from '@/types/invoice';
import {
  // getOneMonthAgo,
  // getYesterday,
  EARLIEST_INVOICE_DATE,
  dateToYearMonth,
} from '@/constants/invoice';

function localDateToYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// function defaultOrderListDateRangePersist(): { fromYmd: string; toYmd: string } {
//   return {
//     fromYmd: localDateToYmd(getOneMonthAgo()),
//     toYmd: localDateToYmd(getYesterday()),
//   };
// }

/** 第一步「自定义金额」月份控件：null 表示已清空（接口仍走默认区间） */
type AmountMonthRangePersist = { startMonth: string; endMonth: string } | null;

interface InvoiceState {
  // 步骤导航
  currentStep: number; // 0=主页, 1=选择账单, 2=确认信息, 3=提交成功, 4=管理抬头

  // 开票流程跨步骤数据
  invoiceType: FapiaoType;
  selectedOrders: Map<number, FapiaoOrder>;
  amountInput: string;
  startMonth: string;
  endMonth: string;
  issuableAmount: number; // 分

  // 发票抬头缓存
  cachedTitle: FapiaoTitle | null;

  /** 从抬头页关闭/保存后回到的步骤：null=首页(0)，1/2/3=对应开票步骤 */
  returnStepAfterTitleEdit: number | null;

  /** 第一步可开票订单：筛选与分页（跨步骤保留） */
  orderListProductTypeFilter: string;
  orderListCurrentPage: number;
  /** null 表示未选日期区间（与清空日期筛选一致） */
  orderListDateRangePersist: { fromYmd: string; toYmd: string } | null;
  amountMonthRange: AmountMonthRangePersist;

  /** 首页开票记录列表：筛选与分页（站内保留；从站外进入发票页或登出时清除） */
  recordListStatusFilter: string;
  recordListCurrentPage: number;
  /** null 表示未选申请时间区间 */
  recordListDateRangePersist: { fromYmd: string; toYmd: string } | null;

  // 方法
  setStep: (step: number) => void;
  setInvoiceType: (type: FapiaoType) => void;
  toggleOrder: (order: FapiaoOrder) => void;
  /** 当前列表页：若本页已全选则取消本页全部，否则将本页订单全部加入选中 */
  toggleSelectAllOrdersOnPage: (pageOrders: FapiaoOrder[]) => void;
  clearSelectedOrders: () => void;
  setAmountInput: (val: string) => void;
  setStartMonth: (month: string) => void;
  setEndMonth: (month: string) => void;
  setIssuableAmount: (amount: number) => void;
  setCachedTitle: (title: FapiaoTitle | null) => void;
  setReturnStepAfterTitleEdit: (step: number | null) => void;
  setOrderListProductTypeFilter: (filter: string) => void;
  setOrderListCurrentPage: (page: number) => void;
  setOrderListDateRange: (range: DateRange | undefined) => void;
  setAmountMonthRange: (mr: { startMonth: string; endMonth: string } | undefined) => void;
  setRecordListStatusFilter: (filter: string) => void;
  setRecordListCurrentPage: (page: number) => void;
  setRecordListDateRange: (range: DateRange | undefined) => void;
  resetRecordListFilters: () => void;
  resetFlow: () => void;

  // 计算属性
  getSelectedOrderCount: () => number;
  getSelectedOrderTotalAmount: () => number;
  getCommitAmount: () => number;
}

const getDefaultMonths = () => {
  const now = new Date();
  return {
    startMonth: dateToYearMonth(EARLIEST_INVOICE_DATE),
    endMonth: dateToYearMonth(now),
  };
};

const INITIAL_MONTHS = getDefaultMonths();

export const useInvoiceStore = create<InvoiceState>((set, get) => ({
  currentStep: 0,
  invoiceType: 'by_order',
  selectedOrders: new Map(),
  amountInput: '',
  startMonth: INITIAL_MONTHS.startMonth,
  endMonth: INITIAL_MONTHS.endMonth,
  issuableAmount: 0,
  cachedTitle: null,
  returnStepAfterTitleEdit: null,
  orderListProductTypeFilter: '',
  orderListCurrentPage: 1,
  orderListDateRangePersist: null,
  amountMonthRange: {
    startMonth: INITIAL_MONTHS.startMonth,
    endMonth: INITIAL_MONTHS.endMonth,
  },
  recordListStatusFilter: '',
  recordListCurrentPage: 1,
  recordListDateRangePersist: null,

  setStep: (step: number) => set({ currentStep: step }),

  setInvoiceType: (type: FapiaoType) => set({ invoiceType: type }),

  toggleOrder: (order: FapiaoOrder) => {
    const current = get().selectedOrders;
    const next = new Map(current);
    if (next.has(order.id)) {
      next.delete(order.id);
    } else {
      next.set(order.id, order);
    }
    set({ selectedOrders: next });
  },

  toggleSelectAllOrdersOnPage: (pageOrders: FapiaoOrder[]) => {
    if (pageOrders.length === 0) return;
    const current = get().selectedOrders;
    const allSelected = pageOrders.every(o => current.has(o.id));
    const next = new Map(current);
    if (allSelected) {
      for (const o of pageOrders) {
        next.delete(o.id);
      }
    } else {
      for (const o of pageOrders) {
        next.set(o.id, o);
      }
    }
    set({ selectedOrders: next });
  },

  clearSelectedOrders: () => set({ selectedOrders: new Map() }),

  setAmountInput: (val: string) => set({ amountInput: val }),

  setStartMonth: (month: string) => set({ startMonth: month }),

  setEndMonth: (month: string) => set({ endMonth: month }),

  setIssuableAmount: (amount: number) => set({ issuableAmount: amount }),

  setCachedTitle: (title: FapiaoTitle | null) => set({ cachedTitle: title }),

  setReturnStepAfterTitleEdit: (step: number | null) => set({ returnStepAfterTitleEdit: step }),

  setOrderListProductTypeFilter: (filter: string) =>
    set({ orderListProductTypeFilter: filter, orderListCurrentPage: 1 }),

  setOrderListCurrentPage: (page: number) => set({ orderListCurrentPage: page }),

  setOrderListDateRange: (range: DateRange | undefined) =>
    set({
      orderListDateRangePersist:
        range?.from && range?.to
          ? { fromYmd: localDateToYmd(range.from), toYmd: localDateToYmd(range.to) }
          : null,
      orderListCurrentPage: 1,
    }),

  setAmountMonthRange: (mr: { startMonth: string; endMonth: string } | undefined) =>
    set({
      amountMonthRange:
        mr != null && mr.startMonth && mr.endMonth
          ? { startMonth: mr.startMonth, endMonth: mr.endMonth }
          : null,
    }),

  setRecordListStatusFilter: (filter: string) =>
    set({ recordListStatusFilter: filter, recordListCurrentPage: 1 }),

  setRecordListCurrentPage: (page: number) => set({ recordListCurrentPage: page }),

  setRecordListDateRange: (range: DateRange | undefined) =>
    set({
      recordListDateRangePersist:
        range?.from && range?.to
          ? { fromYmd: localDateToYmd(range.from), toYmd: localDateToYmd(range.to) }
          : null,
      recordListCurrentPage: 1,
    }),

  resetRecordListFilters: () =>
    set({
      recordListStatusFilter: '',
      recordListCurrentPage: 1,
      recordListDateRangePersist: null,
    }),

  resetFlow: () => {
    const months = getDefaultMonths();
    set({
      currentStep: 0,
      invoiceType: 'by_order',
      selectedOrders: new Map(),
      amountInput: '',
      startMonth: months.startMonth,
      endMonth: months.endMonth,
      issuableAmount: 0,
      returnStepAfterTitleEdit: null,
      orderListProductTypeFilter: '',
      orderListCurrentPage: 1,
      orderListDateRangePersist: null,
      amountMonthRange: { startMonth: months.startMonth, endMonth: months.endMonth },
    });
  },

  getSelectedOrderCount: () => {
    return get().selectedOrders.size;
  },

  getSelectedOrderTotalAmount: () => {
    let total = 0;
    get().selectedOrders.forEach(order => {
      total += order.fapiao_issuable_amount;
    });
    return total;
  },

  getCommitAmount: () => {
    const state = get();
    if (state.invoiceType === 'by_order') {
      return state.getSelectedOrderTotalAmount();
    }
    const val = parseFloat(state.amountInput);
    if (isNaN(val) || val <= 0) return 0;
    return Math.round(val * 100); // 元转分
  },
}));

// 登出时清空发票缓存
eventManager.on('user:logout', () => {
  useInvoiceStore.getState().resetFlow();
  useInvoiceStore.getState().resetRecordListFilters();
  useInvoiceStore.setState({ cachedTitle: null });
});
