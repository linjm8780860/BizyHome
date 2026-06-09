'use client';

import React, { useState, forwardRef } from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import { zhCN } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';
import { Calendar as CalendarIcon, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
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
}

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
}: DateRangePickerProps) {
  const [startDate, setStartDate] = useState<Date | undefined>(date?.from);
  const [endDate, setEndDate] = useState<Date | undefined>(date?.to);

  // Sync internal state with props if they change
  React.useEffect(() => {
    setStartDate(date?.from);
    setEndDate(date?.to);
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

  // Custom Input Component
  const CustomInput = forwardRef<HTMLButtonElement, any>(({ value, onClick }, ref) => (
    <Button
      ref={ref}
      onClick={onClick}
      variant="ghost"
      className={cn(
        'rounded-full px-4 h-9 gap-2 justify-start text-left font-normal bg-[#1E1E2E] hover:text-white hover:bg-[#334156] transition-colors border border-transparent hover:border-slate-700',
        !startDate && 'text-gray-400',
        startDate && 'text-white',
        className
      )}
    >
      {customTrigger ? (
        customTrigger
      ) : (
        <>
          <CalendarIcon className="w-2.5 h-2.5" />

          {startDate ? (
            endDate ? (
              <span>
                {format(startDate, rangeFormat)} - {format(endDate, rangeFormat)}
              </span>
            ) : (
              <span>{format(startDate, singleFormat)}</span>
            )
          ) : (
            <span className="flex min-w-0 items-center gap-2 truncate">{placeholder}</span>
          )}
          {(startDate || endDate) && (
            <div
              role="button"
              tabIndex={0}
              className="ml-1 p-0.5 rounded-full hover:bg-gray-700/50 cursor-pointer text-gray-400 hover:text-red-400 transition-colors"
              onClick={clearDate}
            >
              <X className="w-2 h-2" />
            </div>
          )}
        </>
      )}
    </Button>
  ));
  CustomInput.displayName = 'CustomInput';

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
        selected={startDate}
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
        customInput={<CustomInput />}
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
