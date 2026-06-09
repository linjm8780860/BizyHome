'use client';

import React from 'react';
import { Search, X } from 'lucide-react';

interface ModelZooSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  /** Enter 时立即触发查询（不等待输入防抖） */
  onApplyNow?: (value: string) => void;
  onClear: () => void;
}

export default function ModelZooSearchBar({
  value,
  onChange,
  onApplyNow,
  onClear,
}: ModelZooSearchBarProps) {
  return (
    <div className="w-full box-border flex flex-col flex-nowrap justify-start items-start">
      <div className="flex h-[44px] w-full flex-row flex-nowrap items-center overflow-hidden rounded-[10px] border border-solid border-[rgba(51,65,85,1)] bg-[rgba(15,23,42,1)] pl-[12px] pr-[10px]">
        <Search size={18} color="rgba(148,163,184,1)" className="shrink-0" aria-hidden />
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onApplyNow?.(e.currentTarget.value);
            }
          }}
          placeholder="搜索模型"
          className="min-w-0 flex-1 bg-transparent px-[10px] font-['SF_Pro'] text-[14px] leading-[20px] text-[rgba(241,245,249,1)] outline-none placeholder:text-[rgba(148,163,184,0.85)]"
          aria-label="搜索模型"
        />
        {value.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full text-[rgba(148,163,184,1)] transition-colors hover:bg-[rgba(30,41,59,1)] hover:text-[rgba(241,245,249,1)]"
            aria-label="清空"
          >
            <X size={16} strokeWidth={2} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
