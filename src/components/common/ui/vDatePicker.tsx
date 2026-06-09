'use client';

import React, { forwardRef } from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import { zhCN } from 'date-fns/locale';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { format, isSameDay, setHours, setMinutes } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import 'react-datepicker/dist/react-datepicker.css';

// 注册中文语言包
registerLocale('zh-CN', zhCN);

interface VDatePickerProps {
  className?: string;
  date?: Date;
  onDateChange?: (date: Date | undefined) => void;
  placeholder?: string;
  minDate?: Date;
  showTimeSelect?: boolean;
}

export function VDatePicker({
  className,
  date,
  onDateChange,
  placeholder = '选择有效时间',
  minDate = new Date(),
  showTimeSelect = true,
}: VDatePickerProps) {
  const clearDate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDateChange) {
      onDateChange(undefined);
    }
  };

  // Custom Input Component
  const CustomInput = forwardRef<HTMLButtonElement, any>(({ onClick }, ref) => (
    <Button
      ref={ref}
      onClick={onClick}
      variant="outline"
      className={cn(
        'w-full justify-start text-left font-normal bg-[#0f172a] border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors h-11',
        !date && 'text-muted-foreground',
        className
      )}
    >
      <CalendarIcon className="mr-2 h-4 w-4" />
      {date ? (
        format(date, showTimeSelect ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd')
      ) : (
        <span>{placeholder}</span>
      )}
      {date && (
        <div
          role="button"
          tabIndex={0}
          className="ml-auto p-0.5 rounded-full hover:bg-gray-700/50 cursor-pointer text-gray-400 hover:text-red-400 transition-colors"
          onClick={clearDate}
        >
          <X className="w-3 h-3" />
        </div>
      )}
    </Button>
  ));
  CustomInput.displayName = 'CustomInput';

  return (
    <div className="relative v-date-picker-wrapper w-full">
      <style jsx global>{`
        .v-date-picker-wrapper .react-datepicker {
          font-family: inherit;
          background-color: #020617;
          border: 1px solid #1e293b;
          border-radius: 1rem;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
          padding: 1rem;
          color: #e2e8f0;
        }
        .v-date-picker-wrapper .react-datepicker__header {
          background-color: transparent;
          border-bottom: none;
        }
        .v-date-picker-wrapper .react-datepicker__current-month {
          color: #fff;
          margin-bottom: -1rem;
        }
        .v-date-picker-wrapper .react-datepicker__day {
          color: #fff;
          border-radius: 0.5rem;
        }
        .v-date-picker-wrapper .react-datepicker__day:hover {
          background-color: #334155;
        }
        .v-date-picker-wrapper .react-datepicker__day--selected {
          background-color: #7c3aed !important;
        }
        .v-date-picker-wrapper .react-datepicker__day--disabled {
          color: #475569 !important;
          cursor: not-allowed;
          background-color: transparent !important;
        }
        .v-date-picker-wrapper .react-datepicker__day--disabled:hover {
          background-color: transparent !important;
        }
        .v-date-picker-wrapper .react-datepicker__time-container {
          border-left: 1px solid #1e293b;
          background-color: #020617;
        }
        .v-date-picker-wrapper .react-datepicker__time {
          background-color: #020617;
          color: #fff;
        }
        .v-date-picker-wrapper .react-datepicker__time-list-item:hover {
          background-color: #334155 !important;
        }
        .v-date-picker-wrapper .react-datepicker__navigation {
          margin-top: 1rem;
        }
        .v-date-picker-wrapper .react-datepicker__time-list-item--selected {
          background-color: #7c3aed !important;
        }
        .v-date-picker-wrapper .react-datepicker__time-list-item--disabled {
          color: #475569 !important;
          cursor: not-allowed;
          background-color: transparent !important;
        }
        .v-date-picker-wrapper .react-datepicker__time-list-item--disabled:hover {
          background-color: transparent !important;
        }
        .v-date-picker-wrapper .react-datepicker__header--time {
          background-color: transparent;
          color: #fff;
        }
      `}</style>
      <DatePicker
        selected={date}
        onChange={(d: Date | null) => onDateChange && onDateChange(d || undefined)}
        locale="zh-CN"
        showTimeSelect={showTimeSelect}
        timeFormat="HH:mm"
        timeIntervals={30}
        timeCaption="时间"
        dateFormat="yyyy-MM-dd HH:mm"
        minDate={minDate}
        minTime={
          // 如果没有选日期（默认今天），或者选的日期是 minDate 同一天，则限制时间
          !date || (minDate && isSameDay(date, minDate))
            ? minDate
            : setHours(setMinutes(new Date(), 0), 0)
        }
        maxTime={setHours(setMinutes(new Date(), 59), 23)}
        customInput={<CustomInput />}
        popperPlacement="bottom-start"
      />
    </div>
  );
}
