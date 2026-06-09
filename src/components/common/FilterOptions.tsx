'use client';

import React, { useState, useMemo } from 'react';
import { cn } from '@/utils/utils';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterSubset {
  key: string;
  label: string;
  options: FilterOption[];
  singleSelect?: boolean; // 是否单选，默认为 false（多选）
  showSearch?: boolean;
}

/**
 * 计算选中数量
 * @param selectedValues 选中的值
 * @param singleSelect 是否单选
 * @returns 选中数量，如果没选中返回 0
 */
export function getSelectedCount(
  selectedValues: string | string[] | boolean | null | undefined,
  singleSelect?: boolean
): number {
  if (selectedValues === null || selectedValues === undefined || selectedValues === '') {
    return 0;
  }

  if (singleSelect) {
    // 单选模式：有值就返回 1
    if (typeof selectedValues === 'boolean') {
      return 1;
    }
    return selectedValues ? 1 : 0;
  } else {
    // 多选模式：返回数组长度
    if (Array.isArray(selectedValues)) {
      return selectedValues.length;
    }
    return 0;
  }
}

/**
 * 计算多分组选中的总数量
 * @param selectedValues 选中的值，格式：{ [subsetKey]: string[] }
 * @returns 选中总数量
 */
export function getSubsetsSelectedCount(selectedValues: Record<string, string[]>): number {
  console.log('selectedValues', selectedValues);

  const shouldReduce =
    selectedValues.model_types.includes('Application') ||
    selectedValues.model_types.includes('Workflow');
  return (
    Object.values(selectedValues).reduce((total, values) => total + (values?.length || 0), 0) -
    (shouldReduce ? 1 : 0)
  );
}

export interface FilterOptionsProps {
  /** 选项列表 */
  options: FilterOption[];
  /** 当前选中的值（单选时为单个值，多选时为数组） */
  selectedValues: string | string[] | boolean | null;
  /** 是否单选模式，默认为 false（多选） */
  singleSelect?: boolean;
  /** 点击选项时的回调 */
  onOptionClick: (value: string) => void;
  /** 自定义样式类名 */
  className?: string;
  /** 选中状态的样式类名 */
  selectedClassName?: string;
  /** 未选中状态的样式类名 */
  unselectedClassName?: string;
}

/**
 * 筛选选项列表组件
 * 支持单选和多选模式
 */
export function FilterOptions({
  options,
  selectedValues,
  singleSelect = false,
  onOptionClick,
  className,
  selectedClassName = 'bg-[#6D28D9]',
  unselectedClassName = 'hover:bg-[#3A3A3A]',
  searchKeyword,
}: FilterOptionsProps & { searchKeyword?: string }) {
  const isSelected = (value: string): boolean => {
    if (singleSelect) {
      // 单选模式：比较单个值
      return (selectedValues as string[]).includes(value);
    } else {
      // 多选模式：检查是否在数组中
      if (Array.isArray(selectedValues)) {
        return selectedValues.includes(value);
      }
      return false;
    }
  };

  // 根据搜索关键词过滤选项
  const filteredOptions = useMemo(() => {
    if (!searchKeyword || searchKeyword.trim() === '') {
      return options;
    }
    const keyword = searchKeyword.toLowerCase().trim();
    return options.filter(
      option =>
        option.label.toLowerCase().includes(keyword) || option.value.toLowerCase().includes(keyword)
    );
  }, [options, searchKeyword]);

  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {filteredOptions.map(option => {
        const selected = isSelected(option.value);
        return (
          <div
            key={option.value}
            className={cn(
              'px-2 py-1 cursor-pointer text-xs',
              selected ? selectedClassName : unselectedClassName
            )}
            onClick={e => {
              e.stopPropagation();
              onOptionClick(option.value);
            }}
          >
            {option.label}
          </div>
        );
      })}
    </div>
  );
}

export interface FilterOptionsGroupProps {
  /** 分组标题 */
  title: string;
  /** 选项列表 */
  options: FilterOption[];
  /** 当前选中的值（单选时为单个值，多选时为数组） */
  selectedValues: string | string[];
  /** 是否单选模式，默认为 false（多选） */
  singleSelect?: boolean;
  /** 点击选项时的回调 */
  onOptionClick: (value: string) => void;
  /** 自定义样式类名 */
  className?: string;
  /** 是否显示搜索框，默认为 true */
  showSearch?: boolean;
}

/**
 * 带标题的筛选选项分组组件
 */
export function FilterOptionsGroup({
  title,
  options,
  selectedValues,
  singleSelect = false,
  onOptionClick,
  className,
  showSearch = false,
}: FilterOptionsGroupProps) {
  const [searchKeyword, setSearchKeyword] = useState('');

  return (
    <div className={cn('p-2', className)}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm font-bold text-[#F9FAFB] leading-4">{title}</div>
        {showSearch && options.length > 3 && (
          <div className="relative flex-1 ml-2">
            <Input
              type="text"
              placeholder="搜索"
              value={searchKeyword}
              onChange={e => {
                e.stopPropagation();
                setSearchKeyword(e.target.value);
              }}
              className="h-6 text-xs pl-7 pr-7 bg-[#020617] border-[#334155] text-[#F9FAFB] placeholder:text-[#64748B]"
              onClick={e => e.stopPropagation()}
            />
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#64748B]" />
            {searchKeyword && (
              <X
                className="absolute right-2 top-1/2 -translate-y-1/2 w-[12px] h-[12px] p-[2px] bg-[#1E293B] rounded-full text-[#64748B] cursor-pointer hover:text-[#F9FAFB]"
                onClick={e => {
                  e.stopPropagation();
                  setSearchKeyword('');
                }}
              />
            )}
          </div>
        )}
      </div>
      <FilterOptions
        options={options}
        selectedValues={selectedValues}
        singleSelect={singleSelect}
        onOptionClick={onOptionClick}
        selectedClassName="bg-[#6d28d9] text-[#F9FAFB]"
        unselectedClassName="hover:bg-[#3a3a3a] hover:text-[#F9FAFB] text-[#F9FAFB]"
        searchKeyword={searchKeyword}
      />
    </div>
  );
}

export interface FilterSubsetsProps {
  /** 分组列表 */
  subsets: FilterSubset[];
  /** 当前选中的值，格式：{ [subsetKey]: string[] } */
  selectedValues: Record<string, string[]>;
  /** 点击选项时的回调 */
  onSubsetOptionClick: (subsetKey: string, value: string) => void;
  /** 自定义样式类名 */
  className?: string;
}

/**
 * 多分组筛选选项组件（用于 DialogFilterBar）
 */
export function FilterSubsets({
  subsets,
  selectedValues,
  onSubsetOptionClick,
  className,
}: FilterSubsetsProps) {
  return (
    <div className={cn('py-2 bg-[#020617]', className)}>
      {subsets.map(subset => {
        const subsetValues = selectedValues[subset.key] || [];
        return (
          <FilterOptionsGroup
            key={subset.key}
            title={subset.label}
            options={subset.options}
            selectedValues={subsetValues}
            singleSelect={subset.singleSelect}
            showSearch={subset.label === '基础模型'}
            onOptionClick={value => onSubsetOptionClick(subset.key, value)}
          />
        );
      })}
    </div>
  );
}
