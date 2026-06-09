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
import { EARLIEST_INVOICE_DATE } from '@/constants/invoice';

// 注册中文语言包
registerLocale('zh-CN', zhCN);

interface DateRangePickerProps {
  className?: string;
  date?: DateRange;
  onDateChange?: (date: DateRange | undefined) => void;
  placeholder?: string;
}

export function InvoiceDateRangePicker({
  className,
  date,
  onDateChange,
  placeholder = '选择日期范围',
}: DateRangePickerProps) {
  const [startDate, setStartDate] = useState<Date | undefined>(date?.from);
  const [endDate, setEndDate] = useState<Date | undefined>(date?.to);

  // Sync internal state with props if they change
  React.useEffect(() => {
    setStartDate(date?.from);
    setEndDate(date?.to);
  }, [date]);

  const handleChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setStartDate(start || undefined);
    setEndDate(end || undefined);
  };

  const handleCalendarClose = () => {
    if (!onDateChange) return;
    if (!startDate && !endDate) return;

    // 只有在关闭弹窗时，才执行补齐逻辑并通知父组件
    onDateChange({
      from: startDate || EARLIEST_INVOICE_DATE,
      to: endDate || new Date(),
    });
  };

  const clearDate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStartDate(undefined);
    setEndDate(undefined);
    if (onDateChange) {
      onDateChange(undefined);
    }
  };

  // Custom Input Component
  const CustomInput = forwardRef<HTMLButtonElement, any>(({ value, onClick }, ref) => (
    <Button
      ref={ref}
      onClick={onClick}
      variant="ghost"
      className={cn(
        'rounded-full px-4 h-9 gap-2 justify-start text-left font-normal bg-[#1E1E2E] hover:text-white hover:bg-[#334156] transition-colors border border-transparent hover:border-slate-700',
        !startDate && 'text-gray-400',
        startDate && 'text-white', // Consistent styling when selected
        className
      )}
    >
      <CalendarIcon className="w-4 h-4" />
      {startDate ? (
        endDate ? (
          <span>
            {format(startDate, 'yyyy/MM/dd')} - {format(endDate, 'yyyy/MM/dd')}
          </span>
        ) : (
          <span>{format(startDate, 'yyyy-MM-dd')}</span>
        )
      ) : (
        <span className="flex items-center gap-2">
          开始时间 <span className="text-gray-600">—</span> 结束时间
        </span>
      )}
      {(startDate || endDate) && (
        <div
          role="button"
          tabIndex={0}
          className="ml-1 p-0.5 rounded-full hover:bg-gray-700/50 cursor-pointer text-gray-400 hover:text-red-400 transition-colors"
          onClick={clearDate}
        >
          <X className="w-3 h-3" />
        </div>
      )}
    </Button>
  ));
  CustomInput.displayName = 'InvoiceDateRangePickerInput';

  return (
    <div className="relative date-range-picker-wrapper">
      <style jsx global>{`
        .date-range-picker-wrapper .react-datepicker-popper {
          z-index: 50 !important;
        }
        .date-range-picker-wrapper .react-datepicker {
          font-family: inherit;
          background-color: #020617; /* Dark slate-950 */
          border: 1px solid #1e293b; /* Slate-800 */
          border-radius: 1rem;
          box-shadow:
            0 10px 15px -3px rgba(0, 0, 0, 0.5),
            0 4px 6px -2px rgba(0, 0, 0, 0.3);
          padding: 1rem;
          color: #e2e8f0;
        }

        /* Header */
        .date-range-picker-wrapper .react-datepicker__header {
          background-color: transparent;
          border-bottom: none;
          padding-top: 0;
        }

        .date-range-picker-wrapper .react-datepicker__current-month {
          color: #fff;
          font-weight: 500;
          font-size: 1rem;
          margin-bottom: 1rem;
        }

        .date-range-picker-wrapper .react-datepicker__day-names {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }

        .date-range-picker-wrapper .react-datepicker__day-name {
          color: #94a3b8; /* Slate-400 */
          width: 2.5rem;
          line-height: 2.5rem;
          margin: 0;
        }

        /* Months Container */
        .date-range-picker-wrapper .react-datepicker {
          display: flex;
        }

        .date-range-picker-wrapper .react-datepicker__month-container {
          float: none;
        }

        /* Days */
        .date-range-picker-wrapper .react-datepicker__month {
          margin: 0.5rem;
        }

        .date-range-picker-wrapper .react-datepicker__day {
          color: #fff; /* White for better visibility */
          width: 2.5rem;
          line-height: 2.5rem;
          margin: 0;
          border-radius: 0.5rem;
        }

        .date-range-picker-wrapper .react-datepicker__day:hover {
          background-color: #334155; /* Slate-700 */
        }

        .date-range-picker-wrapper .react-datepicker__day--outside-month {
          color: #475569; /* Slate-600 */
          visibility: visible;
        }

        /* Triangle Arrow */
        .date-range-picker-wrapper .react-datepicker__triangle {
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
        locale="zh-CN"
        monthsShown={2}
        popperPlacement="bottom-end"
        dateFormat="yyyy-MM-dd"
        customInput={<CustomInput />}
        formatWeekDay={nameOfDay => nameOfDay.substr(-1)}
        renderCustomHeader={({ monthDate, customHeaderCount, decreaseMonth, increaseMonth }) => (
          <div className="flex items-center justify-between px-2 mb-4">
            {/* Show Prev Arrow only on first month */}
            <div className={`w-8 ${customHeaderCount === 1 ? 'invisible' : ''}`}>
              <button
                onClick={decreaseMonth}
                type="button"
                className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            <span className="text-white font-medium text-lg">
              {format(monthDate, 'yyyy年 MM月')}
            </span>

            {/* Show Next Arrow only on last month */}
            <div className={`w-8 ${customHeaderCount === 0 ? 'invisible' : ''}`}>
              <button
                onClick={increaseMonth}
                type="button"
                className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      />
    </div>
  );
}
