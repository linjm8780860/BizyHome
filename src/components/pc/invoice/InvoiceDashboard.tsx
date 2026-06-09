'use client';

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { CircleHelp, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { InvoiceDateRangePicker } from '@/components/ui/invoice-date-range-picker';
import { DateRange } from 'react-day-picker';

import FastRedModal from '@/components/pc/invoice/FastRedModal';
import InvoiceDashboardNoticePanel from '@/components/pc/invoice/InvoiceDashboardNoticePanel';
import { fetchFapiaoAmount, fetchFapiaoList } from '@/services/invoiceService';
import { useAuthStore } from '@/store/authStore';
import { useInvoiceStore } from '@/store/invoiceStore';
import type { FapiaoRecord, FapiaoAmountInfo } from '@/types/invoice';
import {
  STATUS_FILTER_OPTIONS,
  getStatusDisplay,
  getGenreDisplay,
  fenToYuan,
  dateToStartTimestamp,
  dateToEndTimestamp,
  EARLIEST_INVOICE_DATE,
  dateToYearMonth,
} from '@/constants/invoice';

/** 发票冲红问卷（飞书表单） */
const INVOICE_FAST_RED_SURVEY_URL =
  'https://siliconflow.feishu.cn/share/base/form/shrcnqiLKGP0RHAZEgQHTMgUT1D';

function recordListPersistToDateRange(
  p: { fromYmd: string; toYmd: string } | null
): DateRange | undefined {
  if (p === null) return undefined;
  const parseYmd = (ymd: string) => {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  return { from: parseYmd(p.fromYmd), to: parseYmd(p.toYmd) };
}

// ====== 余额面板 ======
const InvoiceBalancePanel = memo(function InvoiceBalancePanel({
  amountInfo,
  onManageTitle,
  onStartInvoice,
}: {
  amountInfo: FapiaoAmountInfo;
  onManageTitle: () => void;
  onStartInvoice: () => void;
}) {
  return (
    <div className="w-full box-border flex flex-col flex-nowrap justify-start items-start">
      <div className="w-full overflow-hidden rounded-[8px] box-border bg-[rgba(15,_23,_42,_1)] flex flex-row flex-nowrap justify-start items-start py-[10px] px-[16px]">
        <div className="w-full flex justify-between items-end">
          <div className="flex flex-col justify-center items-start">
            <div className="h-[22px] box-border flex flex-row flex-nowrap justify-start items-center">
              <div className="font-['Inter'] text-[14px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[160%] font-normal">
                剩余可开票金额
              </div>
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <CircleHelp className="w-4 h-4 text-slate-400 ml-[8px] cursor-pointer hover:text-slate-200 outline-none" />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="w-[320px] p-3 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50"
                  >
                    <div className="text-[12px] text-[rgba(203,213,225,1)] leading-[20px] font-normal">
                      <p className="mb-1 text-[rgba(226,232,240,1)] font-medium">可开具范围：</p>
                      <p className="pl-2">1. 截止至t-1日及之前的消费账单金额</p>
                      <p className="pl-2">2. 截止至t-1日及之前的已购买的非金币类产品金额</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <div className="h-[32.43px] box-border flex flex-row flex-nowrap justify-start items-end mt-[14px]">
              <div className="flex flex-row flex-nowrap justify-start items-end">
                <div className="font-['Inter'] text-[14px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[160%] tracking-widest font-normal pb-1">
                  ¥
                </div>
                <div className="ml-[6px] font-['PingFang_SC'] text-[36px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[160%] font-medium leading-none">
                  {fenToYuan(amountInfo.fapiao_issuable_amount ?? 0)}
                </div>
              </div>

              <div className="flex flex-row flex-nowrap justify-start items-center ml-[12px] pb-1">
                <div className="font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(148,163,184,1)] leading-[160%] tracking-widest font-normal">
                  当前已开票
                </div>
                <div className="ml-[6px] font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(148,163,184,1)] leading-[160%] tracking-widest font-normal">
                  ¥{fenToYuan(amountInfo.fapiao_issued_amount ?? 0)}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-row flex-nowrap items-center">
            <button
              onClick={onManageTitle}
              className="h-[28px] px-4 rounded-[18px] box-border bg-[rgba(51,_65,_85,_1)] hover:bg-[#475569] transition-colors flex justify-center items-center cursor-pointer"
            >
              <span className="font-['PingFang_SC'] text-[12px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[20px] font-semibold">
                管理发票信息
              </span>
            </button>
            <button
              onClick={onStartInvoice}
              className="h-[28px] px-4 rounded-[18px] box-border bg-[rgba(110,_41,_246,_1)] hover:bg-[#8349fa] transition-colors flex justify-center items-center ml-[12px] cursor-pointer"
            >
              <span className="font-['PingFang_SC'] text-[12px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[20px] font-semibold">
                申请开票
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

// ====== 单行记录 ======
const InvoiceRecordRow = memo(function InvoiceRecordRow({
  record,
  isLast,
  onFastRed,
}: {
  record: FapiaoRecord;
  isLast: boolean;
  onFastRed: (id: number) => void;
}) {
  const st = getStatusDisplay(record.status);
  const genreLabel = getGenreDisplay(record.fapiao_genre);

  return (
    <div
      className={`w-full h-[52px] flex flex-row items-center transition-colors hover:bg-slate-800 ${
        !isLast ? 'border-b border-[rgba(51,65,85,1)]' : ''
      }`}
    >
      <div className="w-[24%] min-w-[200px] pl-[35px] font-['Inter'] text-[14px] text-[rgba(226,232,240,1)] font-medium truncate pr-4">
        {record.order_no || '—'}
      </div>
      <div className="w-[18%] min-w-[150px] pl-[26px] font-['Inter'] text-[14px] text-[rgba(226,232,240,1)]">
        {record.fapiao_date}
      </div>
      <div className="w-[15%] min-w-[100px] pl-[26px] font-['Inter'] text-[14px] text-[rgba(226,232,240,1)]">
        ¥ {fenToYuan(record.fapiao_amount)}
      </div>
      <div className="w-[15%] min-w-[100px] pl-[16px]">
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger className="font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] opacity-80 cursor-pointer border-b border-dashed border-slate-500 hover:opacity-100 transition-opacity">
              {genreLabel}
            </TooltipTrigger>
            <TooltipContent
              side="top"
              className="p-3 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50"
            >
              <div className="text-[12px] text-[rgba(203,213,225,1)] leading-[20px] font-normal flex flex-col gap-1">
                <div>
                  <span className="text-slate-400">发票抬头：</span>
                  {record.org_name || record.person_name || '-'}
                </div>
                {record.tax_no && (
                  <div>
                    <span className="text-slate-400">纳税人识别号：</span>
                    {record.tax_no}
                  </div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <div className="w-[12%] min-w-[100px] pl-[16px]">
        <div
          className={`px-2 py-[2px] inline-flex items-center justify-center rounded-[7px] border-solid border ${st.bg}`}
        >
          <span
            className={`font-['Alibaba_PuHuiTi'] text-[12px] font-medium leading-[20px] ${st.color}`}
          >
            {st.label}
          </span>
        </div>
      </div>
      <div className="w-[16%] min-w-[150px] pl-[16px] flex items-center gap-4">
        {record.is_legacy ? (
          <span className="font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
            已经线下交付
          </span>
        ) : (
          <>
            {/* 蓝票下载：success, doing_fast_red, fast_red 状态展示 */}
            {(record.status === 'success' ||
              record.status === 'doing_fast_red' ||
              record.status === 'fast_red') &&
              record.result_url && (
                <a
                  href={record.result_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-['PingFang_SC'] text-[14px] text-[#6E29F6] hover:opacity-90 cursor-pointer"
                >
                  下载发票
                </a>
              )}

            {/* 红票下载：仅 fast_red 且有 red_url 时展示 */}
            {record.status === 'fast_red' && record.red_url && (
              <a
                href={record.red_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-['PingFang_SC'] text-[14px] text-[#6E29F6] hover:opacity-90 cursor-pointer"
              >
                下载红票
              </a>
            )}

            {/* 冲红按钮：仅 success 时展示（false 临时隐藏） */}
            {record.status === 'success' && false && (
              <span
                onClick={() => onFastRed(record.id)}
                className="font-['PingFang_SC'] text-[14px] text-[#db4e66] hover:text-[#e86b80] cursor-pointer"
              >
                冲红
              </span>
            )}

            {/* 引导问卷 */}
            {record.status === 'success' && (
              <span className="inline-flex items-center gap-1 font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                <TooltipProvider delayDuration={200}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <CircleHelp className="w-4 h-4 text-slate-400 cursor-default hover:text-slate-200 outline-none shrink-0" />
                    </TooltipTrigger>
                    <TooltipContent
                      side="top"
                      className="max-w-[280px] p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50"
                    >
                      <span className="text-[12px] text-[rgba(203,213,225,1)] leading-[20px]">
                        前往填写问卷
                        <a
                          href={INVOICE_FAST_RED_SURVEY_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#6E29F6] hover:underline"
                        >
                          发票冲红申请
                        </a>
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                需要冲红？
              </span>
            )}

            {/* 兜底：无可用操作时显示 - */}
            {!(
              record.status === 'success' ||
              record.status === 'doing_fast_red' ||
              record.status === 'fast_red'
            ) && (
              <span className="font-['Inter'] text-[14px] text-[rgba(226,232,240,1)] opacity-50">
                -
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
});

// ====== 主组件 ======
export default function InvoiceDashboard() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const setStep = useInvoiceStore(s => s.setStep);
  const recordListStatusFilter = useInvoiceStore(s => s.recordListStatusFilter);
  const recordListCurrentPage = useInvoiceStore(s => s.recordListCurrentPage);
  const recordListDateRangePersist = useInvoiceStore(s => s.recordListDateRangePersist);
  const setRecordListStatusFilter = useInvoiceStore(s => s.setRecordListStatusFilter);
  const setRecordListCurrentPage = useInvoiceStore(s => s.setRecordListCurrentPage);
  const setRecordListDateRange = useInvoiceStore(s => s.setRecordListDateRange);

  const dateRange = useMemo(
    () => recordListPersistToDateRange(recordListDateRangePersist),
    [recordListDateRangePersist]
  );

  const [amountInfo, setAmountInfo] = useState<FapiaoAmountInfo>({
    fapiao_issuable_amount: 0,
    fapiao_issued_amount: 0,
  });
  const [records, setRecords] = useState<FapiaoRecord[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [isFastRedModalOpen, setIsFastRedModalOpen] = useState(false);
  const [selectedRedFapiaoId, setSelectedRedFapiaoId] = useState<number | null>(null);

  const loadAmount = useCallback(() => {
    fetchFapiaoAmount({
      start_month: dateToYearMonth(EARLIEST_INVOICE_DATE),
      end_month: dateToYearMonth(new Date()),
    })
      .then(res => setAmountInfo(res))
      .catch(console.error);
  }, []);

  // 与 authStore 同步：未登录不请求；登录成功后会变为 true 并自动拉取（仅 mount 的 useEffect 不会因 router.refresh 再跑）
  useEffect(() => {
    if (!isAuthenticated) return;
    loadAmount();
  }, [isAuthenticated, loadAmount]);

  // 加载列表
  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = {
        page: recordListCurrentPage,
        pageSize: 8,
      };
      if (recordListStatusFilter) params.status = recordListStatusFilter;
      const dr = recordListPersistToDateRange(recordListDateRangePersist);
      if (dr?.from) params.start_time = dateToStartTimestamp(dr.from);
      if (dr?.to) params.end_time = dateToEndTimestamp(dr.to);

      const res = await fetchFapiaoList(params);
      // 过滤掉红票（金额为负）
      const blueRecords = (res.list || []).filter(r => r.fapiao_amount > 0);
      setRecords(blueRecords);
      const pageSize = res.page_size || 20;
      const total = res.total || 0;
      setTotalPages(Math.max(1, Math.ceil(total / pageSize)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [recordListCurrentPage, recordListStatusFilter, recordListDateRangePersist]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadList();
  }, [isAuthenticated, loadList]);

  const handleFastRed = useCallback((id: number) => {
    setSelectedRedFapiaoId(id);
    setIsFastRedModalOpen(true);
  }, []);

  const handleFastRedSuccess = useCallback(() => {
    loadList();
  }, [loadList]);

  const handleManageTitleFromDashboard = useCallback(() => {
    useInvoiceStore.getState().setReturnStepAfterTitleEdit(null);
    setStep(4);
  }, [setStep]);

  return (
    <div className="w-full h-full flex justify-center items-stretch px-[24px] relative overflow-y-auto box-border">
      <div className="w-full min-h-[680px] rounded-[8px] box-border shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] bg-[rgba(2,_6,_23,_1)] flex flex-col justify-start items-start p-[20px_20px_20px_20px] relative z-10">
        {/* Title */}
        <div className="w-full h-[49px] box-border flex flex-row flex-nowrap justify-start items-center pt-[16px]">
          <div className="font-['PingFang_SC'] text-[20px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[24px] font-semibold flex items-center">
            发票管理
          </div>
        </div>

        <div className="w-full flex-1 rounded-[16px] box-border flex flex-col justify-start items-start pb-[8px] mt-[16px]">
          {/* Top Info Notice */}
          <InvoiceDashboardNoticePanel />

          {/* Top Panel - Balance */}
          <InvoiceBalancePanel
            amountInfo={amountInfo}
            onManageTitle={handleManageTitleFromDashboard}
            onStartInvoice={() => setStep(1)}
          />

          {/* Table Tools */}
          <div className="w-full h-[30px] box-border flex flex-row flex-nowrap justify-between items-center mt-[16px]">
            <div className="flex justify-start items-center">
              <div className="font-['Inter'] text-[14px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[160%] font-normal">
                开票记录
              </div>
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <CircleHelp className="w-4 h-4 text-slate-400 ml-[8px] cursor-pointer hover:text-slate-200 outline-none" />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="w-[320px] p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50"
                  >
                    <span className="text-[12px] text-[rgba(203,213,225,1)] leading-[20px]">
                      申请发票将于3个工作日内发送至您的邮箱或手机；您也可以在此处自行下载。
                    </span>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <div className="flex flex-row flex-nowrap justify-end items-center">
              {/* Status Filter */}
              <Select
                value={recordListStatusFilter || 'all'}
                onValueChange={v => {
                  setRecordListStatusFilter(v === 'all' ? '' : v);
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
                  {STATUS_FILTER_OPTIONS.map(opt => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="focus:bg-slate-700 focus:text-[#F1F5F9] cursor-pointer"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Date Filter */}
              <div className="ml-[16px] h-[30px] flex items-center">
                <InvoiceDateRangePicker
                  date={dateRange}
                  onDateChange={dr => {
                    setRecordListDateRange(dr);
                  }}
                  className="h-[30px] rounded-[5px] border-[#334155] border-[0.50px] bg-transparent hover:bg-slate-800 text-[#F1F5F9] text-[12px] px-3 gap-2 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="w-full box-border flex flex-col flex-1 mt-[16px] overflow-hidden min-h-0">
            <div className="w-full rounded-[8px] border-[rgba(51,65,85,1)] border-solid border box-border flex flex-col flex-1 min-h-0">
              {/* The Header */}
              <div className="w-full h-[52px] rounded-t-[8px] bg-[#0F172A] flex flex-row items-center">
                <div className="w-[24%] min-w-[200px] pl-[35px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                  开具编号
                </div>
                <div className="w-[18%] min-w-[150px] pl-[26px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                  申请时间
                </div>
                <div className="w-[15%] min-w-[100px] pl-[26px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                  申请金额
                </div>
                <div className="w-[15%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                  发票类型
                </div>
                <div className="w-[12%] min-w-[100px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                  发票状态
                </div>
                <div className="w-[16%] min-w-[150px] pl-[16px] font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                  操作
                </div>
              </div>

              {/* The Body */}
              <div className="w-full flex-col flex bg-[rgba(2,6,23,0.5)] flex-1 min-h-[260px] relative overflow-y-auto">
                {loading ? (
                  <div className="absolute inset-0 flex justify-center items-center bg-[rgba(2,6,23,0.3)] z-20">
                    <Loader2 className="w-8 h-8 text-[#6E29F6] animate-spin" />
                  </div>
                ) : null}
                {records.length > 0 ? (
                  records.map((record, index) => (
                    <InvoiceRecordRow
                      key={record.id}
                      record={record}
                      isLast={index === records.length - 1}
                      onFastRed={handleFastRed}
                    />
                  ))
                ) : !loading ? (
                  <div className="w-full flex-1 flex justify-center items-center font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                    暂无开票记录，点击右上角可开具发票
                  </div>
                ) : (
                  <div className="w-full flex-1" />
                )}
              </div>
            </div>

            {/* Pagination Controls */}
            <div className="w-full flex justify-center mt-[12px]">
              <div className="flex items-center h-[24px]">
                <ChevronLeft
                  className={`w-[20px] h-[20px] ${recordListCurrentPage > 1 ? 'text-white cursor-pointer hover:text-slate-300' : 'text-slate-600 cursor-not-allowed'}`}
                  onClick={() =>
                    recordListCurrentPage > 1 && setRecordListCurrentPage(recordListCurrentPage - 1)
                  }
                />
                <div className="mx-[12px] font-['Inter'] text-[14px] text-[rgba(241,245,249,1)]">
                  <span className="text-white">{recordListCurrentPage} </span>/ {totalPages}
                </div>
                <ChevronRight
                  className={`w-[20px] h-[20px] ${recordListCurrentPage < totalPages ? 'text-white cursor-pointer hover:text-slate-300' : 'text-slate-600 cursor-not-allowed'}`}
                  onClick={() =>
                    recordListCurrentPage < totalPages &&
                    setRecordListCurrentPage(recordListCurrentPage + 1)
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <FastRedModal
        isOpen={isFastRedModalOpen}
        onClose={() => setIsFastRedModalOpen(false)}
        fapiaoId={selectedRedFapiaoId}
        onSuccess={handleFastRedSuccess}
      />
    </div>
  );
}
