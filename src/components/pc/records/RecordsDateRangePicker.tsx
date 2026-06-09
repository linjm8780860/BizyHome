'use client';

import React, { useState, forwardRef } from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import { zhCN } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';
import { Calendar as CalendarIcon, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, isSameDay, isSameYear } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import 'react-datepicker/dist/react-datepicker.css';

// 注册中文语言包
registerLocale('zh-CN', zhCN);

/** 起止时刻闭区间，用于 filterTime（与 minDate/maxDate 同日边界一致） */
export interface DateRangeTimeFilterBounds {
  minInstant: Date;
  maxInstant: Date;
}

interface DateRangePickerProps {
  className?: string;
  date?: DateRange;
  onDateChange?: (date: DateRange | undefined) => void;
  placeholder?: string;
  displayFormat?: string;
  customTrigger?: React.ReactNode;
  /** 可选最早日期（含当日 00:00 起选） */
  minDate?: Date;
  maxDate?: Date;
  /** 为 true 时展示时间列；默认 false，不影响现有仅日期用法 */
  showTimeSelect?: boolean;
  /** 打开日历时默认定位的月份（如昨天所在月） */
  openToDate?: Date;
  /** 与 showTimeSelect 配合，限制可选时刻 */
  rangeTimeBounds?: DateRangeTimeFilterBounds;
  /** 合并到触发区日期/占位文案的 span（覆盖默认 text-[12px]） */
  triggerLabelClassName?: string;
}

interface CustomInputProps {
  value?: string;
  onClick?: () => void;
  startDate?: Date;
  endDate?: Date;
  customPlaceholder?: string;
  className?: string;
  customTrigger?: React.ReactNode;
  rangeFormat: string;
  singleFormat: string;
  clearDate: (e: React.MouseEvent) => void;
  formatRange: (start: Date, end: Date) => string;
  triggerLabelClassName?: string;
}

const CustomInput = forwardRef<HTMLButtonElement, CustomInputProps>(
  (
    {
      onClick,
      startDate,
      endDate,
      customPlaceholder,
      className,
      customTrigger,
      singleFormat,
      clearDate,
      formatRange,
      triggerLabelClassName,
    },
    ref
  ) => (
    <Button
      ref={ref}
      onClick={onClick}
      variant="ghost"
      className={cn(
        'rounded-full px-4 h-9 gap-2 justify-start text-left font-normal transition-colors border border-transparent',
        !startDate && 'text-[rgba(148,163,184,1)]',
        startDate && 'text-white',
        className
      )}
    >
      {customTrigger ? (
        customTrigger
      ) : (
        <>
          <CalendarIcon className="w-4 h-4 shrink-0 opacity-60" />

          {startDate ? (
            <span className={cn('flex-1 truncate text-[12px]', triggerLabelClassName)}>
              {endDate ? formatRange(startDate, endDate) : format(startDate, singleFormat)}
            </span>
          ) : (
            <span className={cn('flex-1 truncate text-[12px]', triggerLabelClassName)}>
              {customPlaceholder}
            </span>
          )}
          {(startDate || endDate) && (
            <div
              role="button"
              tabIndex={0}
              className="ml-auto p-1 rounded-full hover:bg-white/10 cursor-pointer text-slate-400 hover:text-white transition-colors shrink-0"
              onClick={clearDate}
            >
              <X className="w-3.5 h-3.5" />
            </div>
          )}
        </>
      )}
    </Button>
  )
);
CustomInput.displayName = 'CustomInput';

export function DateRangePicker({
  className,
  date,
  onDateChange,
  placeholder = '选择日期范围',
  displayFormat,
  customTrigger,
  minDate,
  maxDate,
  showTimeSelect = false,
  openToDate,
  rangeTimeBounds,
  triggerLabelClassName,
}: DateRangePickerProps) {
  const [startDate, setStartDate] = useState<Date | undefined>(date?.from);
  const [endDate, setEndDate] = useState<Date | undefined>(date?.to);

  // Sync internal state with props ONLY when selection is not in progress or prop explicitly changes
  React.useEffect(() => {
    if (date?.from !== startDate || date?.to !== endDate) {
      setStartDate(date?.from);
      setEndDate(date?.to);
    }
  }, [date]);

  const onChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setStartDate(start || undefined);
    setEndDate(end || undefined);

    // Only update parent when BOTH dates are selected or cleared
    if (onDateChange && ((start && end) || (!start && !end))) {
      onDateChange({
        from: start || undefined,
        to: end || undefined,
      });
    }
  };

  const clearDate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStartDate(undefined);
    setEndDate(undefined);
    if (onDateChange) {
      onDateChange(undefined);
    }
  };

  const defaultRangeFormat = showTimeSelect ? 'yyyy-MM-dd HH:mm' : 'MM/dd';
  const defaultSingleFormat = showTimeSelect ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd';
  const rangeFormat = displayFormat || defaultRangeFormat;
  const singleFormat = displayFormat || defaultSingleFormat;

  const formatRange = (start: Date, end: Date) => {
    if (displayFormat) {
      return `${format(start, displayFormat)} - ${format(end, displayFormat)}`;
    }

    if (showTimeSelect) {
      if (isSameDay(start, end)) {
        return `${format(start, 'yyyy-MM-dd HH:mm')} - ${format(end, 'HH:mm')}`;
      }
      if (isSameYear(start, end)) {
        return `${format(start, 'yyyy-MM-dd HH:mm')} - ${format(end, 'MM-dd HH:mm')}`;
      }
      return `${format(start, 'yyyy-MM-dd HH:mm')} - ${format(end, 'yyyy-MM-dd HH:mm')}`;
    }

    if (isSameDay(start, end)) {
      return format(start, 'yyyy-MM-dd');
    }
    if (isSameYear(start, end)) {
      return `${format(start, 'MM-dd')} - ${format(end, 'MM-dd')}`;
    }
    return `${format(start, 'yyyy-MM-dd')} - ${format(end, 'yyyy-MM-dd')}`;
  };

  const filterTime =
    showTimeSelect && rangeTimeBounds
      ? (t: Date) => {
          const x = t.getTime();
          return (
            x >= rangeTimeBounds.minInstant.getTime() && x <= rangeTimeBounds.maxInstant.getTime()
          );
        }
      : undefined;

  const pickerDateFormat = showTimeSelect ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd';

  const customInputRef = (
    <CustomInput
      startDate={startDate}
      endDate={endDate}
      customPlaceholder={placeholder}
      className={className}
      customTrigger={customTrigger}
      rangeFormat={rangeFormat}
      singleFormat={singleFormat}
      clearDate={clearDate}
      formatRange={formatRange}
      triggerLabelClassName={triggerLabelClassName}
    />
  );

  return (
    <div className="relative date-range-picker-wrapper">
      <style jsx global>{`
        .date-range-picker-wrapper .react-datepicker-popper {
          z-index: 50 !important;
        }
        .date-range-picker-wrapper .react-datepicker {
          font-family: inherit;
          background-color: #020617;
          border: 1px solid #1e293b;
          border-radius: 1rem;
          box-shadow:
            0 10px 15px -3px rgba(0, 0, 0, 0.5),
            0 4px 6px -2px rgba(0, 0, 0, 0.3);
          padding: 0.4rem;
          color: #e2e8f0;
        }

        .date-range-picker-wrapper .react-datepicker__header {
          background-color: transparent;
          border-bottom: none;
          padding-top: 0;
        }

        .date-range-picker-wrapper .react-datepicker__current-month {
          color: #fff;
          font-weight: 500;
          font-size: 0.8rem;
          margin-bottom: 0.3rem;
        }

        .date-range-picker-wrapper .react-datepicker__day-names {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.08rem;
        }

        .date-range-picker-wrapper .react-datepicker__day-name {
          color: #94a3b8;
          width: 1.7rem;
          line-height: 1.7rem;
          margin: 0;
        }

        .date-range-picker-wrapper .react-datepicker {
          display: flex;
        }

        .date-range-picker-wrapper .react-datepicker__month-container {
          float: none;
        }

        .date-range-picker-wrapper .react-datepicker__month {
          margin: 0.14rem;
        }

        .date-range-picker-wrapper .react-datepicker__day {
          color: #fff;
          width: 1.7rem;
          line-height: 1.7rem;
          margin: 0;
          border-radius: 0.3rem;
        }

        .date-range-picker-wrapper .react-datepicker__day:hover {
          background-color: #334155;
        }

        .date-range-picker-wrapper .react-datepicker__day--outside-month {
          color: #475569;
          visibility: visible;
        }

        .date-range-picker-wrapper .react-datepicker__day--disabled {
          color: #475569;
          opacity: 0.5;
          cursor: not-allowed;
        }

        .date-range-picker-wrapper .react-datepicker__day--disabled:hover {
          background-color: transparent;
        }

        .date-range-picker-wrapper .react-datepicker__triangle {
          display: none;
        }

        .date-range-picker-wrapper .react-datepicker__time-container {
          border-left: 1px solid #1e293b;
          background-color: #020617;
        }
        .date-range-picker-wrapper .react-datepicker__time {
          background-color: #020617;
          color: #fff;
        }
        .date-range-picker-wrapper .react-datepicker__time-list-item:hover {
          background-color: #334155 !important;
        }
        .date-range-picker-wrapper .react-datepicker__time-list-item--selected {
          background-color: #7c3aed !important;
        }
        .date-range-picker-wrapper .react-datepicker__time-list-item--disabled {
          color: #475569 !important;
          cursor: not-allowed;
          background-color: transparent !important;
        }
        .date-range-picker-wrapper .react-datepicker__header--time {
          background-color: transparent;
          color: #fff;
        }
      `}</style>
      <DatePicker
        selected={endDate || startDate}
        onChange={onChange}
        startDate={startDate}
        endDate={endDate}
        selectsRange
        locale="zh-CN"
        monthsShown={2}
        minDate={minDate}
        maxDate={maxDate}
        openToDate={openToDate}
        showTimeSelect={showTimeSelect}
        timeFormat="HH:mm"
        timeIntervals={1}
        timeCaption="时间"
        filterTime={filterTime}
        popperPlacement={customTrigger ? 'bottom' : 'bottom-end'}
        dateFormat={pickerDateFormat}
        placeholderText={placeholder}
        customInput={customInputRef}
        shouldCloseOnSelect={!showTimeSelect}
        formatWeekDay={nameOfDay => nameOfDay.substr(-1)}
        renderCustomHeader={({ monthDate, customHeaderCount, decreaseMonth, increaseMonth }) => (
          <div className="flex items-center justify-between px-1 mb-0.75">
            {/* Show Prev Arrow only on first month */}
            <div className={`w-5 ${customHeaderCount === 1 ? 'invisible' : ''}`}>
              <button
                onClick={decreaseMonth}
                type="button"
                className="p-0.5 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-2.5 h-2.5" />
              </button>
            </div>

            <span className="text-white font-medium text-sm">
              {format(monthDate, 'yyyy年 MM月')}
            </span>

            {/* Show Next Arrow only on last month */}
            <div className={`w-5 ${customHeaderCount === 0 ? 'invisible' : ''}`}>
              <button
                onClick={increaseMonth}
                type="button"
                className="p-0.5 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <ChevronRight className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
        )}
      />
    </div>
  );
}
