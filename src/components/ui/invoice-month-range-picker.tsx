'use client';

import React, { useState, forwardRef } from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import { zhCN } from 'date-fns/locale';
import { Calendar as CalendarIcon, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import 'react-datepicker/dist/react-datepicker.css';
import { EARLIEST_INVOICE_DATE, dateToYearMonth } from '@/constants/invoice';

registerLocale('zh-CN', zhCN);

const EARLIEST_MONTH = dateToYearMonth(EARLIEST_INVOICE_DATE);

export interface MonthRange {
  startMonth: string; // YYYY-MM
  endMonth: string; // YYYY-MM
}

interface MonthRangePickerProps {
  className?: string;
  value?: MonthRange;
  onChange?: (value: MonthRange | undefined) => void;
  /** YYYY-MM 最早可选月份（含） */
  minMonth?: string;
  /** YYYY-MM 最晚可选月份（含） */
  maxMonth?: string;
  placeholder?: string;
}

const monthStringToDate = (s?: string): Date | undefined => {
  if (!s) return undefined;
  const [y, m] = s.split('-').map(Number);
  if (!y || !m) return undefined;
  return new Date(y, m - 1, 1);
};

const dateToMonthString = (d: Date): string => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const getCurrentMonthString = () => dateToMonthString(new Date());

export function InvoiceMonthRangePicker({
  className,
  value,
  onChange,
  minMonth,
  maxMonth,
}: MonthRangePickerProps) {
  const [startDate, setStartDate] = useState<Date | undefined>(
    monthStringToDate(value?.startMonth)
  );
  const [endDate, setEndDate] = useState<Date | undefined>(monthStringToDate(value?.endMonth));

  React.useEffect(() => {
    setStartDate(monthStringToDate(value?.startMonth));
    setEndDate(monthStringToDate(value?.endMonth));
  }, [value?.startMonth, value?.endMonth]);

  const minDate = monthStringToDate(minMonth);
  const maxDate = monthStringToDate(maxMonth);

  const handleChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setStartDate(start || undefined);
    setEndDate(end || undefined);
  };

  const handleCalendarClose = () => {
    if (!onChange) return;
    if (!startDate && !endDate) return;

    // 只有在关闭弹窗时，才执行补齐逻辑并通知父组件
    onChange({
      startMonth: startDate ? dateToMonthString(startDate) : EARLIEST_MONTH,
      endMonth: endDate ? dateToMonthString(endDate) : getCurrentMonthString(),
    });
  };

  const clearValue = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStartDate(undefined);
    setEndDate(undefined);
    onChange?.(undefined);
  };

  const CustomInput = forwardRef<HTMLButtonElement, any>(({ onClick }, ref) => (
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
      <CalendarIcon className="w-4 h-4" />
      {startDate ? (
        endDate ? (
          <span>
            {dateToMonthString(startDate)} - {dateToMonthString(endDate)}
          </span>
        ) : (
          <span>{dateToMonthString(startDate)}</span>
        )
      ) : (
        <span className="flex items-center gap-2">
          起始月 <span className="text-gray-600">—</span> 终止月
        </span>
      )}
      {(startDate || endDate) && (
        <div
          role="button"
          tabIndex={0}
          className="ml-1 p-0.5 rounded-full hover:bg-gray-700/50 cursor-pointer text-gray-400 hover:text-red-400 transition-colors"
          onClick={clearValue}
        >
          <X className="w-3 h-3" />
        </div>
      )}
    </Button>
  ));
  CustomInput.displayName = 'InvoiceMonthRangePickerInput';

  return (
    <div className="relative month-range-picker-wrapper">
      <style jsx global>{`
        .month-range-picker-wrapper .react-datepicker-popper {
          z-index: 50 !important;
        }
        .month-range-picker-wrapper .react-datepicker {
          font-family: inherit;
          background-color: #020617;
          border: 1px solid #1e293b;
          border-radius: 1rem;
          box-shadow:
            0 10px 15px -3px rgba(0, 0, 0, 0.5),
            0 4px 6px -2px rgba(0, 0, 0, 0.3);
          padding: 1rem;
          color: #e2e8f0;
        }
        .month-range-picker-wrapper .react-datepicker__header {
          background-color: transparent;
          border-bottom: none;
          padding-top: 0;
        }
        .month-range-picker-wrapper .react-datepicker__current-month,
        .month-range-picker-wrapper .react-datepicker__header__year {
          color: #fff;
          font-weight: 500;
          font-size: 1rem;
          margin-bottom: 1rem;
        }
        .month-range-picker-wrapper .react-datepicker__month-wrapper {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }
        .month-range-picker-wrapper .react-datepicker__month-text {
          color: #fff;
          width: 4rem;
          line-height: 2.5rem;
          margin: 0.25rem;
          border-radius: 0.5rem;
        }
        .month-range-picker-wrapper .react-datepicker__month-text:hover {
          background-color: #334155;
        }
        .month-range-picker-wrapper .react-datepicker__month--disabled,
        .month-range-picker-wrapper .react-datepicker__month-text--disabled {
          color: #475569 !important;
          cursor: not-allowed;
        }
        .month-range-picker-wrapper .react-datepicker__month-text--in-range,
        .month-range-picker-wrapper .react-datepicker__month-text--in-selecting-range {
          background-color: rgba(110, 41, 246, 0.25);
          color: #fff;
        }
        .month-range-picker-wrapper .react-datepicker__month-text--selected,
        .month-range-picker-wrapper .react-datepicker__month-text--range-start,
        .month-range-picker-wrapper .react-datepicker__month-text--range-end {
          background-color: #6e29f6;
          color: #fff;
        }
        .month-range-picker-wrapper .react-datepicker__triangle {
          display: none;
        }
      `}</style>
      <DatePicker
        selected={startDate}
        onChange={handleChange}
        onCalendarClose={handleCalendarClose}
        startDate={startDate}
        endDate={endDate}
        selectsRange
        showMonthYearPicker
        locale="zh-CN"
        popperPlacement="bottom-end"
        dateFormat="yyyy-MM"
        minDate={minDate}
        maxDate={maxDate}
        customInput={<CustomInput />}
        renderCustomHeader={({ date, decreaseYear, increaseYear }) => {
          const minY = minDate?.getFullYear();
          const maxY = maxDate?.getFullYear();
          const cur = date.getFullYear();
          const prevDisabled = minY != null && cur <= minY;
          const nextDisabled = maxY != null && cur >= maxY;
          return (
            <div className="flex items-center justify-between px-2 mb-4">
              <button
                onClick={decreaseYear}
                disabled={prevDisabled}
                type="button"
                className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-white font-medium text-lg">{cur} 年</span>
              <button
                onClick={increaseYear}
                disabled={nextDisabled}
                type="button"
                className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          );
        }}
      />
    </div>
  );
}
