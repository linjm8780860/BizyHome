import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { OrderBy, SortOption } from '@/types/workbench';
import { ORDER_BY_OPTIONS, SORT_OPTIONS } from '@/constants/workbench';

interface SortDropdownProps {
  currentSort: SortOption;
  currentOrder: OrderBy;
  onChange: (sort: SortOption, order: OrderBy) => void;
}

export default function SortDropdown({ currentSort, currentOrder, onChange }: SortDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSortChange = (sort: SortOption) => {
    onChange(sort, currentOrder);
    setIsOpen(false);
  };

  const handleOrderChange = (order: OrderBy) => {
    onChange(currentSort, order);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center h-[36px] rounded-[8px] hover:bg-[rgba(255,255,255,0.05)] transition-all gap-[4px] px-[12px] group"
      >
        <ArrowUpDown className="w-4 h-4 text-slate-400 group-hover:text-slate-200" />
        <span className="font-['Inter'] text-[14px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[24px] font-normal">
          排序
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-[140px] bg-[#0F172A] p-[6px] border border-[rgba(100,116,139,0.5)] rounded-[8px] shadow-xl z-50 overflow-hidden py-1 backdrop-blur-md">
          <div className="flex flex-col">
            {SORT_OPTIONS.map(opt => (
              <button
                key={`sort-${opt.value}`}
                onClick={() => handleSortChange(opt.value)}
                className={`flex items-center px-3 py-2 text-sm text-left rounded-[8px] transition-colors ${currentSort === opt.value ? 'bg-[rgba(51,65,85,1)] text-white' : 'text-[rgba(241,245,249,1)] hover:bg-white/10'}`}
              >
                <span className="flex-1 font-['Inter']">{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="h-[1px] bg-white/10 my-1 mx-2"></div>

          <div className="flex flex-col">
            {ORDER_BY_OPTIONS.map(opt => (
              <button
                key={`order-${opt.value}`}
                onClick={() => handleOrderChange(opt.value)}
                className={`flex items-center px-3 py-2 rounded-[8px] text-sm text-left transition-colors ${currentOrder === opt.value ? 'bg-[rgba(51,65,85,1)] text-white' : 'text-[rgba(241,245,249,1)] hover:bg-white/10'}`}
              >
                <span className="flex-1 font-['Inter']">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
