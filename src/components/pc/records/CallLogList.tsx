'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { startOfDay, subDays } from 'date-fns';
import { useSimpleVirtualList } from '@/app/pc/community/hooks/useSimpleVirtualList';
import { useSearchParams } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Search, Info, ChevronDown, X, AlarmClockOff } from 'lucide-react';
import { CallLogItem, CallType } from '@/types/callLog';
import { callLogService } from '@/services/callLogService';
import { cn } from '@/lib/utils';
import { DateRangePicker } from './RecordsDateRangePicker';
import { useCallLogFilterStore } from '@/store/callLogFilterStore';
import {
  formatCostTime,
  getCallLogResourceNameLabel,
  getStatusLabel,
  getStatusStyle,
  getStatusOptions,
} from '@/utils/callLogUtils';
import recordBg from '@/assets/images/records/records-bg.jpg';
import { HeaderCell, DataCell } from './DetailShared';
import notFoundImg from '@/assets/images/records/not_found.png';
import { maskApiKeySecret } from '@/utils/apiKeyMask';
import { useToast } from '@/components/ui/use-toast';
import {
  formatCallLogApiDateTime,
  getCallLogTimeBounds,
  getDefaultCallLogCreatedTimeRange,
  validateCallLogCreatedRange,
} from '@/utils/callLogTimeRange';

/** 单次多取几条，减少快速滚动时连续触底请求次数（接口需支持任意 page_size） */
const PAGE_SIZE = 40;
const LOG_ROW_HEIGHT_PX = 66;
/** 距底部多少行即预拉下一页 */
const LOAD_MORE_PREFETCH_ROWS = 8;

/** 与筛选栏 DateRangePicker 触发器 hover 一致：hover:bg-[#334156]、hover:text-white */
const RECORDS_SELECT_TRIGGER_HOVER = 'transition-colors hover:bg-[#334156] hover:text-white';
const RECORDS_SELECT_ITEM_HIGHLIGHT =
  'cursor-pointer focus:bg-[#334156] focus:text-white data-[highlighted]:bg-[#334156] data-[highlighted]:text-white';

/** 表头、数据行不换行（配合 truncate 省略） */
const CALL_LOG_TABLE_NOWRAP = 'whitespace-nowrap';

function getCallLogListNameHref(callType: CallType, log: CallLogItem): string | undefined {
  if (callType === 'trd_api_record' && log.trd_api_node_id != null && log.trd_api_node_id > 0) {
    return `/pc/modelzoo/${log.endpoint || log.trd_api_node_id}?id=${log.trd_api_node_id}`;
  }
  if (callType === 'comfy_task') {
    if (log.web_app_id != null && log.web_app_id > 0) {
      return `/community/app/${log.web_app_id}`;
    }
    if (log.bizy_model_id != null && log.bizy_model_id > 0) {
      return `/community/app/${log.bizy_model_id}`;
    }
  }
  return undefined;
}

function FilterSelectTrailingIcon({
  hasValue,
  clearLabel,
  onClear,
}: {
  hasValue: boolean;
  clearLabel: string;
  onClear: () => void;
}) {
  if (!hasValue) {
    return <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 opacity-60" aria-hidden />;
  }
  return (
    <div className="ml-1 flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        tabIndex={-1}
        aria-label={clearLabel}
        className="pointer-events-auto hidden h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-white/10 group-hover:flex"
        onPointerDown={e => {
          e.preventDefault();
          e.stopPropagation();
          onClear();
        }}
      >
        <X className="h-3.5 w-3.5 text-slate-400" />
      </button>
      <ChevronDown
        className="h-4 w-4 shrink-0 text-slate-400 opacity-60 group-hover:hidden"
        aria-hidden
      />
    </div>
  );
}

export default function CallLogList() {
  const searchParams = useSearchParams();
  const endpointQueryParam = searchParams.get('endpoint');
  const applyEndpointQueryFromUrl = useCallLogFilterStore(s => s.applyEndpointQueryFromUrl);
  const callType = useCallLogFilterStore(s => s.callType);
  const status = useCallLogFilterStore(s => s.status);
  const requestId = useCallLogFilterStore(s => s.requestId);
  const webAppId = useCallLogFilterStore(s => s.webAppId);
  const endpoint = useCallLogFilterStore(s => s.endpoint);
  const selectedApiKey = useCallLogFilterStore(s => s.selectedApiKey);
  const dateRange = useCallLogFilterStore(s => s.dateRange);
  const createdTimeFilterCleared = useCallLogFilterStore(s => s.createdTimeFilterCleared);
  const setCallType = useCallLogFilterStore(s => s.setCallType);
  const setStatus = useCallLogFilterStore(s => s.setStatus);
  const setRequestId = useCallLogFilterStore(s => s.setRequestId);
  const setWebAppId = useCallLogFilterStore(s => s.setWebAppId);
  const setEndpoint = useCallLogFilterStore(s => s.setEndpoint);
  const setSelectedApiKey = useCallLogFilterStore(s => s.setSelectedApiKey);
  const setDateRange = useCallLogFilterStore(s => s.setDateRange);

  const logs = useCallLogFilterStore(s => s.logs);
  const hasMore = useCallLogFilterStore(s => s.hasMore);
  const setLogs = useCallLogFilterStore(s => s.setLogs);
  const setNextPage = useCallLogFilterStore(s => s.setNextPage);
  const setHasMore = useCallLogFilterStore(s => s.setHasMore);
  const setScrollTop = useCallLogFilterStore(s => s.setScrollTop);

  const [apiKeyList, setApiKeyList] = useState<
    { id: number; key: string; name: string; expiredAt: string | null }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const isFetchingRef = useRef(false);
  const { toast } = useToast();

  const callLogPickerBounds = useMemo(() => getCallLogTimeBounds(new Date()), []);
  const openToYesterday = useMemo(() => startOfDay(subDays(new Date(), 1)), []);

  /** 未手动清空时，默认创建时间：昨天零点～今天日终（与规范一致） */
  useLayoutEffect(() => {
    const s = useCallLogFilterStore.getState();
    if (s.createdTimeFilterCleared) return;
    if (s.dateRange?.from && s.dateRange?.to) return;
    setDateRange(getDefaultCallLogCreatedTimeRange(new Date()));
  }, [setDateRange, dateRange, createdTimeFilterCleared, callType]);

  const fetchLogs = useCallback(
    async (isLoadMore = false) => {
      if (isFetchingRef.current) return;

      const snapshot = useCallLogFilterStore.getState();
      if (isLoadMore && !snapshot.hasMore) return;

      isFetchingRef.current = true;
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const webAppIdNum = snapshot.webAppId.trim() ? Number(snapshot.webAppId.trim()) : NaN;
        const current = isLoadMore ? snapshot.nextPage : 1;

        const dr = snapshot.dateRange;
        let start_time: string | undefined;
        let end_time: string | undefined;
        if (dr?.from && dr?.to) {
          const rangeErr = validateCallLogCreatedRange(dr.from, dr.to, new Date());
          if (rangeErr) {
            toast({
              variant: 'destructive',
              title: '创建时间无效',
              description: rangeErr,
            });
            return;
          }
          start_time = formatCallLogApiDateTime(dr.from);
          end_time = formatCallLogApiDateTime(dr.to);
        }

        const params = {
          call_type: snapshot.callType,
          status: snapshot.status || undefined,
          request_id: snapshot.requestId || undefined,
          web_app_id:
            snapshot.callType === 'comfy_task' && Number.isFinite(webAppIdNum)
              ? webAppIdNum
              : undefined,
          endpoint:
            snapshot.callType === 'trd_api_record' && snapshot.endpoint.trim()
              ? snapshot.endpoint.trim()
              : undefined,
          api_key: snapshot.selectedApiKey || undefined,
          current,
          page_size: PAGE_SIZE,
          ...(start_time && end_time ? { start_time, end_time } : {}),
        };

        const res = await callLogService.getMyCalls(params);
        const newList = res?.data?.list || [];
        const total = res?.data?.total;

        if (isLoadMore) {
          setLogs(prev => [...prev, ...newList]);
        } else {
          setLogs(newList);
        }

        const after = useCallLogFilterStore.getState().logs;
        const reachedEnd =
          newList.length === 0 ||
          newList.length < PAGE_SIZE ||
          (typeof total === 'number' && after.length >= total);

        setHasMore(!reachedEnd);
        setNextPage(reachedEnd ? current : current + 1);
      } catch (error) {
        console.error('Failed to fetch logs:', error);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        isFetchingRef.current = false;
      }
    },
    [setHasMore, setLogs, setNextPage, toast]
  );

  const fetchApiKeys = async () => {
    try {
      const res = await callLogService.getApiKeys({ current: 1, page_size: 100 });
      const list = (res?.data?.list || [])
        .map(item => {
          if (!item) return null;
          const secret = item.secret_key ?? item.key;
          if (!secret) return null;
          const raw = item.expired_at;
          const expiredAt = raw != null && String(raw).trim() !== '' ? String(raw).trim() : null;
          return {
            id: item.id,
            key: secret,
            name: item.name ?? '',
            expiredAt,
          };
        })
        .filter(
          (x): x is { id: number; key: string; name: string; expiredAt: string | null } => x != null
        );
      setApiKeyList(list);
    } catch (error) {
      console.error('Failed to fetch api keys:', error);
    }
  };

  useEffect(() => {
    fetchApiKeys();
  }, []);

  const skipCallTypeFetchOnceRef = useRef(true);

  useEffect(() => {
    const ep = endpointQueryParam?.trim();
    if (ep) {
      const defaultRange = getDefaultCallLogCreatedTimeRange(new Date());
      applyEndpointQueryFromUrl(ep, defaultRange);
    }
    fetchLogs(false);
  }, [endpointQueryParam, applyEndpointQueryFromUrl, fetchLogs]);

  useEffect(() => {
    if (skipCallTypeFetchOnceRef.current) {
      skipCallTypeFetchOnceRef.current = false;
      return;
    }
    fetchLogs(false);
  }, [callType, fetchLogs]);

  useEffect(() => {
    const cachedScrollTop = useCallLogFilterStore.getState().scrollTop;
    if (cachedScrollTop > 0 && scrollRef.current) {
      scrollRef.current.scrollTop = cachedScrollTop;
    }
  }, []);

  const virtualListState = useSimpleVirtualList({
    items: logs,
    containerRef: scrollRef,
    itemHeight: LOG_ROW_HEIGHT_PX,
    cols: 1,
    overscan: 12,
    scrollThrottleMs: 10,
  });

  const { handleScroll: virtualHandleScroll } = virtualListState;

  const handleTableScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      virtualHandleScroll(e);
      const target = e.currentTarget;
      setScrollTop(target.scrollTop);
      const threshold = LOG_ROW_HEIGHT_PX * LOAD_MORE_PREFETCH_ROWS + 100;
      const isNearBottom =
        target.scrollTop + target.clientHeight >= target.scrollHeight - threshold;
      if (
        isNearBottom &&
        !isFetchingRef.current &&
        useCallLogFilterStore.getState().hasMore &&
        !loading
      ) {
        fetchLogs(true);
      }
    },
    [virtualHandleScroll, loading, fetchLogs, setScrollTop]
  );

  const handleCallTypeChange = (v: string) => {
    setCallType(v as CallType);
  };

  const handleQuery = () => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setScrollTop(0);
    fetchLogs(false);
  };

  const handleRowClick = (item: CallLogItem) => {
    const url = `/pc/records/${item.request_id}?type=${callType}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const statusOptions = getStatusOptions(callType);

  return (
    <div className="w-full min-h-screen bg-[rgba(2,6,23,1)] flex flex-col items-center pb-[16px]">
      {/* Hero Header Section */}
      <div className="w-full aspect-[1512/260] relative overflow-hidden flex flex-col justify-start items-start pt-[48px] pr-[70px] pb-[48px] pl-[70px]">
        <div className="absolute inset-0 z-0">
          <Image
            src={recordBg}
            className="h-full w-full object-cover object-top"
            alt=""
            unoptimized
          />
        </div>
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(2, 6, 23, 0) 0%, rgba(2, 6, 23, 0.1) 40%, rgba(2, 6, 23, 0.6) 75%, #020617 100%)',
          }}
          aria-hidden
        />
        <div className="relative z-10 mt-[3%]">
          <div className="h-[40px] flex items-center">
            <h1 className="font-['SF_Pro'] text-[32px] font-bold text-white leading-[20px] whitespace-nowrap">
              我的调用记录
            </h1>
          </div>
          <p className="mt-[12px] font-['PingFang_SC'] text-[16px] font-medium text-[rgba(148,163,184,1)] leading-[20px] whitespace-nowrap">
            可以查询您的API调用历史记录，并通过RequestID、API Key等条件进行筛选
          </p>
          <div className="w-[380px] h-[25px] rounded-[99px] border-[rgba(226,232,240,1)] border border-solid flex items-center px-[12px] mt-[36px] bg-black/10">
            <Info className="w-[16px] h-[16px] text-[rgba(226,232,240,1)]" />
            <span className="ml-[6px] font-['Inter'] text-[12px] font-medium text-[rgba(226,232,240,1)] leading-[20px] whitespace-nowrap">
              提示：平台保留任务记录最长15天，因此将无法查询到更早的任务
            </span>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="w-full px-[48px] mt-[40px] z-20">
        {/* Filter Bar */}
        <div className="w-full flex items-center gap-[12px] mb-[21px] min-w-0">
          <Select value={callType} onValueChange={handleCallTypeChange}>
            <SelectTrigger
              className={cn(
                'w-[140px] shrink-0 h-[36px] rounded-[8px] border-[rgba(100,116,139,1)] border-solid border bg-transparent text-[14px] text-[rgba(241,245,249,1)] focus:ring-0 px-[12px]',
                RECORDS_SELECT_TRIGGER_HOVER
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[rgba(15,23,42,1)] border-[rgba(30,41,59,1)] text-[14px] text-white">
              <SelectItem
                value="trd_api_record"
                className={cn(RECORDS_SELECT_ITEM_HIGHLIGHT, 'text-[14px]')}
              >
                模型服务
              </SelectItem>
              <SelectItem
                value="comfy_task"
                className={cn(RECORDS_SELECT_ITEM_HIGHLIGHT, 'text-[14px]')}
              >
                AI应用
              </SelectItem>
            </SelectContent>
          </Select>

          <div
            className={cn(
              'flex-1 min-w-0 basis-0 h-[36px] rounded-[8px] border-[rgba(100,116,139,1)] border-solid border flex items-center px-[12px] bg-transparent group',
              RECORDS_SELECT_TRIGGER_HOVER
            )}
          >
            <Search className="w-[14px] h-[14px] text-[rgba(148,163,184,1)] flex-shrink-0" />
            <Input
              className="ml-[8px] flex-1 min-w-0 bg-transparent border-none text-[14px] text-[rgba(241,245,249,1)] placeholder:text-[rgba(148,163,184,1)] focus-visible:ring-0 h-full p-0"
              placeholder="任务ID"
              value={requestId}
              onChange={e => setRequestId(e.target.value)}
            />
            {requestId && (
              <button
                type="button"
                onClick={() => setRequestId('')}
                className="ml-1 p-1 hover:bg-white/10 rounded transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5 text-slate-400" />
              </button>
            )}
          </div>

          <div
            className={cn(
              'flex-1 min-w-0 basis-0 h-[36px] rounded-[8px] border-[rgba(100,116,139,1)] border-solid border flex items-center px-[12px] bg-transparent group',
              RECORDS_SELECT_TRIGGER_HOVER
            )}
          >
            <Search className="w-[14px] h-[14px] text-[rgba(148,163,184,1)] flex-shrink-0" />
            <Input
              className="ml-[8px] flex-1 min-w-0 bg-transparent border-none text-[14px] text-[rgba(241,245,249,1)] placeholder:text-[rgba(148,163,184,1)] focus-visible:ring-0 h-full p-0"
              placeholder={callType === 'trd_api_record' ? 'API名称' : 'AI应用ID'}
              value={callType === 'trd_api_record' ? endpoint : webAppId}
              onChange={e =>
                callType === 'trd_api_record'
                  ? setEndpoint(e.target.value)
                  : setWebAppId(e.target.value)
              }
            />
            {(callType === 'trd_api_record' ? endpoint : webAppId) && (
              <button
                type="button"
                onClick={() => (callType === 'trd_api_record' ? setEndpoint('') : setWebAppId(''))}
                className="ml-1 p-1 hover:bg-white/10 rounded transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5 text-slate-400" />
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0 basis-0">
            <TooltipProvider delayDuration={200}>
              <Select value={selectedApiKey} onValueChange={v => setSelectedApiKey(v)}>
                <SelectTrigger
                  hideIcon
                  className={cn(
                    'group h-[36px] w-full rounded-[8px] border border-solid border-[rgba(100,116,139,1)] bg-transparent px-[12px] text-[14px] text-[rgba(241,245,249,1)] focus:ring-0 data-[placeholder]:text-[rgba(148,163,184,1)]',
                    RECORDS_SELECT_TRIGGER_HOVER
                  )}
                >
                  <SelectValue placeholder="API Key">
                    {selectedApiKey
                      ? (() => {
                          const opt = apiKeyList.find(k => k.key === selectedApiKey);
                          return opt
                            ? opt.name
                              ? opt.name
                              : maskApiKeySecret(opt.key)
                            : maskApiKeySecret(selectedApiKey);
                        })()
                      : null}
                  </SelectValue>
                  <FilterSelectTrailingIcon
                    hasValue={Boolean(selectedApiKey)}
                    clearLabel="清空 API Key 筛选"
                    onClear={() => setSelectedApiKey('')}
                  />
                </SelectTrigger>
                <SelectContent className="border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,1)] text-[14px] text-white">
                  {apiKeyList.map(key => {
                    const label = key.name ? key.name : maskApiKeySecret(key.key);
                    return (
                      <SelectItem
                        key={key.id}
                        value={key.key}
                        textValue={label}
                        className={cn(
                          RECORDS_SELECT_ITEM_HIGHLIGHT,
                          'text-[14px]',
                          key.expiredAt &&
                            'text-red-400 focus:bg-red-950/50 focus:text-red-400 data-[highlighted]:bg-red-950/50 data-[highlighted]:text-red-400'
                        )}
                      >
                        {key.expiredAt ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="flex min-w-0 items-center gap-1.5">
                                <AlarmClockOff
                                  className="h-3.5 w-3.5 shrink-0 text-red-400"
                                  aria-hidden
                                />
                                <span className="min-w-0 truncate text-red-400">{label}</span>
                              </span>
                            </TooltipTrigger>
                            <TooltipContent
                              side="right"
                              className="max-w-[320px] border-[#334155] bg-[#1E293B] text-[14px] text-[#F1F5F9]"
                            >
                              过期时间：{key.expiredAt}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          label
                        )}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </TooltipProvider>
          </div>

          <div className="w-[100px] shrink-0">
            <Select value={status} onValueChange={v => setStatus(v)}>
              <SelectTrigger
                hideIcon
                className={cn(
                  'group h-[36px] w-full max-w-[100px] rounded-[8px] border border-solid border-[rgba(100,116,139,1)] bg-transparent px-[12px] text-[14px] text-[rgba(241,245,249,1)] focus:ring-0 data-[placeholder]:text-[rgba(148,163,184,1)] [&>span]:min-w-0 [&>span]:truncate',
                  RECORDS_SELECT_TRIGGER_HOVER
                )}
              >
                <SelectValue placeholder="状态" />
                <FilterSelectTrailingIcon
                  hasValue={Boolean(status)}
                  clearLabel="清空状态筛选"
                  onClear={() => setStatus('')}
                />
              </SelectTrigger>
              <SelectContent className="border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,1)] text-[14px] text-white">
                {statusOptions.map(opt => (
                  <SelectItem
                    key={opt.value}
                    value={opt.value}
                    className={cn(RECORDS_SELECT_ITEM_HIGHLIGHT, 'text-[14px]')}
                  >
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DateRangePicker
            date={dateRange}
            onDateChange={setDateRange}
            displayFormat="yyyy-MM-dd HH:mm"
            showTimeSelect
            minDate={callLogPickerBounds.minDate}
            maxDate={callLogPickerBounds.maxDate}
            openToDate={openToYesterday}
            rangeTimeBounds={{
              minInstant: callLogPickerBounds.minInstant,
              maxInstant: callLogPickerBounds.endOfToday,
            }}
            triggerLabelClassName="text-[14px]"
            className={cn(
              'w-full h-[36px] rounded-[8px] border-[rgba(100,116,139,1)] border-solid border bg-transparent text-[14px] text-[rgba(241,245,249,1)] focus:ring-0 px-[12px]',
              RECORDS_SELECT_TRIGGER_HOVER
            )}
            placeholder="开始时间 — 结束时间"
          />

          <Button
            onClick={handleQuery}
            className="w-[76px] shrink-0 h-[36px] rounded-[8px] bg-[rgba(109,40,217,1)] text-[14px] text-white font-medium hover:bg-[rgba(109,40,217,0.8)] shadow-none"
          >
            查询
          </Button>
        </div>

        <TooltipProvider delayDuration={200}>
          <div className="w-full rounded-[8px] border-[rgba(30,41,59,1)] border-solid border bg-[rgba(15,23,42,1)] overflow-hidden">
            <div
              className="w-full h-[52px] bg-[rgba(30,41,59,1)] flex items-center"
              style={{ scrollbarGutter: 'stable' }}
            >
              <HeaderCell label="任务ID" flex={1.5} className={CALL_LOG_TABLE_NOWRAP} />
              <HeaderCell
                label={getCallLogResourceNameLabel(callType)}
                flex={1.4}
                className={CALL_LOG_TABLE_NOWRAP}
              />
              <HeaderCell label="API Key" flex={1.5} className={CALL_LOG_TABLE_NOWRAP} />
              <HeaderCell label="调用时间" flex={1.5} className={CALL_LOG_TABLE_NOWRAP} />
              <HeaderCell label="状态" flex={0.5} className={CALL_LOG_TABLE_NOWRAP} />
              <HeaderCell label="总耗时" flex={0.6} className={CALL_LOG_TABLE_NOWRAP} />
              <HeaderCell label="完成时间" flex={1.6} className={CALL_LOG_TABLE_NOWRAP} />
            </div>

            <div
              ref={scrollRef}
              onScroll={handleTableScroll}
              className="flex flex-col min-h-[400px] max-h-[600px] overflow-y-auto"
              style={{ scrollbarGutter: 'stable' }}
            >
              {loading ? (
                <div className="flex-1 flex items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-[rgba(109,40,217,1)]" />
                </div>
              ) : logs.length > 0 ? (
                <>
                  <div
                    className="relative w-full shrink-0"
                    style={{
                      height: virtualListState.isVirtualized
                        ? virtualListState.totalHeight
                        : 'auto',
                    }}
                  >
                    <div
                      className="w-full"
                      style={{
                        transform: virtualListState.isVirtualized
                          ? `translateY(${virtualListState.offsetY}px)`
                          : 'none',
                      }}
                    >
                      {(virtualListState.isVirtualized ? virtualListState.visibleItems : logs).map(
                        (log, index) => {
                          if (!log) return null;
                          const actualIndex = virtualListState.isVirtualized
                            ? virtualListState.startIndex + index
                            : index;
                          const nameHref = getCallLogListNameHref(callType, log);
                          return (
                            <div
                              key={`${log.id}-${log.request_id}-${actualIndex}`}
                              onClick={() => handleRowClick(log)}
                              className="w-full h-[66px] flex items-center border-t border-[rgba(30,41,59,1)] hover:bg-white/5 cursor-pointer shrink-0"
                            >
                              <div className="min-w-0 shrink-0" style={{ flex: '1.7 1 0%' }}>
                                <DataCell
                                  value={log.request_id}
                                  width="100%"
                                  className={cn('text-[#4096FF]', CALL_LOG_TABLE_NOWRAP)}
                                />
                              </div>
                              <div
                                style={{ flex: '1.5 1 0%' }}
                                className="min-w-0 h-full"
                                onClick={e => e.stopPropagation()}
                              >
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="w-full h-full flex min-w-0 items-center">
                                      <DataCell
                                        value={
                                          callType === 'trd_api_record'
                                            ? log.endpoint || '--'
                                            : log.web_app_name || '--'
                                        }
                                        width="100%"
                                        href={nameHref}
                                        className={cn(
                                          CALL_LOG_TABLE_NOWRAP,
                                          !nameHref && 'text-[rgba(226,232,240,1)]'
                                        )}
                                      />
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent className="bg-[#1E293B] text-[#F1F5F9] border-[#334155] max-w-[400px] break-all">
                                    {callType === 'trd_api_record'
                                      ? log.endpoint || '--'
                                      : log.web_app_name || '--'}
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                              <DataCell
                                value={log.api_key ? maskApiKeySecret(log.api_key) : '--'}
                                flex={1.5}
                                className={cn(
                                  'text-[rgba(226,232,240,1)] font-mono text-[12px]',
                                  CALL_LOG_TABLE_NOWRAP
                                )}
                              />
                              <DataCell
                                value={log.created_at || '--'}
                                flex={1.5}
                                className={cn('text-[rgba(226,232,240,1)]', CALL_LOG_TABLE_NOWRAP)}
                              />
                              <div className="flex min-w-0 flex-[0.5] items-center px-4">
                                <div
                                  className={cn(
                                    'inline-flex shrink-0 whitespace-nowrap px-[10px] py-[2px] rounded-[7px] border text-[12px]',
                                    getStatusStyle(log.status)
                                  )}
                                >
                                  {getStatusLabel(log.status, callType)}
                                </div>
                              </div>
                              <DataCell
                                value={formatCostTime(log.total_cost_time)}
                                flex={0.5}
                                className={cn('text-[rgba(226,232,240,1)]', CALL_LOG_TABLE_NOWRAP)}
                              />
                              <DataCell
                                value={log.ended_at || '--'}
                                flex={1.6}
                                className={cn('text-[rgba(226,232,240,1)]', CALL_LOG_TABLE_NOWRAP)}
                              />
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                  {loadingMore && (
                    <div className="flex items-center justify-center py-4 shrink-0">
                      <Loader2 className="w-5 h-5 animate-spin text-[rgba(109,40,217,1)]" />
                      <span className="ml-2 text-[14px] text-[rgba(148,163,184,1)]">
                        加载更多...
                      </span>
                    </div>
                  )}
                  {!hasMore && logs.length > 0 && (
                    <div className="flex items-center justify-center py-4 text-[14px] text-[rgba(148,163,184,1)] shrink-0">
                      已加载全部记录
                    </div>
                  )}
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center py-[36px]">
                  <Image
                    src={notFoundImg}
                    className="w-[140px] h-[96px]"
                    alt="no data"
                    unoptimized
                  />
                  <div className="mt-[18px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)] font-semibold">
                    暂无数据
                  </div>
                </div>
              )}
            </div>
          </div>
        </TooltipProvider>
      </div>
    </div>
  );
}
