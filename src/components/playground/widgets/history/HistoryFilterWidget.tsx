import React, { useState, useEffect } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronDown, Check, Loader2, X } from 'lucide-react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { DateRange } from 'react-day-picker';
import { usePlaygroundHistoryStore } from '../../store/usePlaygroundHistoryStore';
import { cn } from '@/lib/utils';
import { startOfDay, endOfDay, format } from 'date-fns';

export const HistoryFilterWidget: React.FC = () => {
  const { filterStartTime, filterEndTime, filterMediaType, applyFilters } =
    usePlaygroundHistoryStore();
  const isFiltering = usePlaygroundHistoryStore(state => state.isFiltering);

  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    if (filterStartTime && filterEndTime) {
      return {
        from: new Date(filterStartTime * 1000),
        to: new Date(filterEndTime * 1000),
      };
    }
    return undefined;
  });

  const [mediaTypeOpen, setMediaTypeOpen] = useState(false);
  const selectedMediaType = filterMediaType || 'ALL';

  useEffect(() => {
    if (filterStartTime && filterEndTime) {
      setDateRange({
        from: new Date(filterStartTime * 1000),
        to: new Date(filterEndTime * 1000),
      });
    } else {
      setDateRange(undefined);
    }
  }, [filterStartTime, filterEndTime]);

  const handleDateChange = (range: DateRange | undefined) => {
    if (isFiltering) return;
    setDateRange(range);

    // Only apply if fully fully selected or fully cleared
    if (!range || (range.from && range.to)) {
      applyFilters({
        filterStartTime: range?.from
          ? Math.floor(startOfDay(range.from).getTime() / 1000)
          : undefined,
        filterEndTime: range?.to ? Math.floor(endOfDay(range.to).getTime() / 1000) : undefined,
        filterMediaType: selectedMediaType === 'ALL' ? undefined : selectedMediaType,
      });
    }
  };

  const handleMediaTypeChange = (type: string) => {
    if (isFiltering) return;
    const newFilterType = type === 'ALL' ? undefined : type;
    setMediaTypeOpen(false);
    applyFilters({
      filterStartTime,
      filterEndTime,
      filterMediaType: newFilterType,
    });
  };

  const hasDateFilter = !!dateRange?.from && !!dateRange?.to;
  const hasTypeFilter = selectedMediaType !== 'ALL';

  const formatDateRange = (range: DateRange | undefined) => {
    if (!range?.from || !range?.to) return '时间';
    const fromStr = format(range.from, 'yyyy-MM-dd');
    const toStr = format(range.to, 'yyyy-MM-dd');
    return fromStr === toStr ? fromStr : `${fromStr} ~ ${toStr}`;
  };

  const mediaTypeLabelMap: Record<string, string> = {
    ALL: '生成类型',
    IMAGE: '图片',
    VIDEO: '视频',
  };

  const CustomTimeTrigger = (
    <div
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors hover:text-white relative group max-w-[220px]',
        hasDateFilter ? 'text-purple-400 font-medium' : 'text-slate-300'
      )}
    >
      <span className="truncate">{formatDateRange(dateRange)}</span>
      {hasDateFilter ? (
        <div
          role="button"
          tabIndex={0}
          className="p-0 rounded-full hover:bg-white/10 text-slate-300 hover:text-red-400 transition-colors shrink-0"
          onClick={e => {
            e.stopPropagation();
            setDateRange(undefined);
            applyFilters({
              filterStartTime: undefined,
              filterEndTime: undefined,
              filterMediaType: selectedMediaType === 'ALL' ? undefined : selectedMediaType,
            });
          }}
        >
          <X className="w-3.5 h-3.5" />
        </div>
      ) : (
        <ChevronDown className="w-3.5 h-3.5 opacity-50 shrink-0" />
      )}
    </div>
  );

  return (
    <div
      aria-busy={isFiltering}
      className={cn(
        'flex items-center rounded-xl bg-slate-950 border border-white/20 px-1 py-1 shadow-md transition-opacity z-[60]',
        isFiltering && 'pointer-events-none opacity-80'
      )}
    >
      {/* Date Filter */}
      <DateRangePicker
        date={dateRange}
        onDateChange={handleDateChange}
        customTrigger={CustomTimeTrigger}
        maxDate={new Date()}
        className="h-auto p-0 bg-transparent border-none hover:bg-white/5 rounded-lg"
      />

      {/* Divider */}
      <div className="w-[1px] h-3 bg-white/20 mx-1" />

      {/* Media Type Filter */}
      <Popover open={mediaTypeOpen} onOpenChange={setMediaTypeOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors hover:text-white hover:bg-white/5 rounded-lg relative max-w-[120px]',
              hasTypeFilter ? 'text-purple-400 font-medium' : 'text-slate-300'
            )}
          >
            <span className={cn('truncate', hasTypeFilter && 'mr-1')}>
              {mediaTypeLabelMap[selectedMediaType] || '生成类型'}
            </span>
            {hasTypeFilter ? (
              <div
                role="button"
                tabIndex={0}
                className="p-0 rounded-full hover:bg-white/10 text-slate-300 hover:text-red-400 transition-colors shrink-0"
                onClick={e => {
                  e.stopPropagation();
                  applyFilters({
                    filterStartTime,
                    filterEndTime,
                    filterMediaType: undefined,
                  });
                }}
              >
                <X className="w-3.5 h-3.5" />
              </div>
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-50 shrink-0" />
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-32 p-1.5 rounded-xl bg-black border border-white/20 shadow-2xl"
          align="end"
          sideOffset={8}
        >
          <div className="flex flex-col gap-1">
            {[
              { label: '全部', value: 'ALL' },
              { label: '图片', value: 'IMAGE' },
              { label: '视频', value: 'VIDEO' },
            ].map(item => (
              <button
                key={item.value}
                onClick={() => handleMediaTypeChange(item.value)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors',
                  selectedMediaType === item.value
                    ? 'bg-purple-500/20 text-purple-400 font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                )}
              >
                {item.label}
                {selectedMediaType === item.value && <Check className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {isFiltering && (
        <div className="flex items-center justify-center pl-1.5 pr-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-300" />
        </div>
      )}
    </div>
  );
};
