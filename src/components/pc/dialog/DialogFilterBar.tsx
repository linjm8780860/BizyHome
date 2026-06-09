'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/utils/utils';
import type { FilterConfig } from './configs/BaseConfig';
import { debounce } from '@/utils/utils';
import searchIcon from '@/assets/images/dialog-search-icon.svg';
import chevronDownIcon from '@/assets/images/dialog-chevron-down.svg';
import filterIcon from '@/assets/images/dialog-filter-icon.svg';
import { FilterSubsets, getSubsetsSelectedCount } from '@/components/common/FilterOptions';

interface DialogFilterBarProps {
  filters: FilterConfig[];
  filterValues: Record<string, any>;
  onFilterChange: (filters: Record<string, any>) => void;
  onFilterTabChange: (filterTab: string) => void;
}

export default function DialogFilterBar({
  filters,
  filterValues,
  onFilterChange,
  onFilterTabChange,
}: DialogFilterBarProps) {
  const [openPopover, setOpenPopover] = useState<string | null>(null);

  const searchFilter = filters.find(f => f.type === 'search');
  const popoverFilters = filters.filter(f => f.type === 'select' || f.type === 'multi-select');
  const debouncedSearchRef = useRef<ReturnType<typeof debounce> | null>(null);
  const tabsFilter = filters.find(f => f.type === 'tabs');
  const tabsList = tabsFilter?.tabs || [];
  const [activeTab, setActiveTab] = useState<string | null>(() => {
    if (tabsFilter && tabsList.length > 1) {
      const tabIdFromFilter = filterValues?.[tabsFilter.key];
      if (typeof tabIdFromFilter === 'string') {
        const isValidTab = tabsList.some((tab: any) => tab.id === tabIdFromFilter);
        if (isValidTab) {
          return tabIdFromFilter;
        }
      }
      return tabsFilter.defaultValue || tabsList[0]?.id || null;
    }
    return null;
  });

  /** filterValues 变化时同步 activeTab */
  useEffect(() => {
    if (tabsFilter && tabsList.length > 1) {
      const tabIdFromFilter = filterValues?.[tabsFilter.key];
      if (typeof tabIdFromFilter === 'string') {
        const isValidTab = tabsList.some((tab: any) => tab.id === tabIdFromFilter);
        if (isValidTab && tabIdFromFilter !== activeTab) {
          setActiveTab(tabIdFromFilter);
        }
      }
    }
  }, [filterValues, tabsFilter, activeTab, tabsList]);
  useEffect(() => {
    debouncedSearchRef.current = debounce((value: string) => {
      onFilterChange({
        ...filterValues,
        keyword: value,
      });
    }, 500);

    return () => {
      if (debouncedSearchRef.current) {
        debouncedSearchRef.current.cancel();
        debouncedSearchRef.current = null;
      }
    };
  }, [onFilterChange, filterValues]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (debouncedSearchRef.current) {
      debouncedSearchRef.current(value);
    }
  }, []);

  const handleSelectChange = useCallback(
    (filterKey: string, value: string) => {
      onFilterChange({
        ...filterValues,
        [filterKey]: value,
      });
      setOpenPopover(null);
    },
    [filterValues, onFilterChange]
  );

  const handleSubsetChange = useCallback(
    (filterKey: string, subsetKey: string, value: string, singleSelect?: boolean) => {
      const currentFilterValue = filterValues[filterKey] || {};
      const subsetValues = currentFilterValue[subsetKey] || [];

      let newValues: string[];
      if (singleSelect) {
        newValues = subsetValues.includes(value) ? [] : [value];
      } else {
        newValues = subsetValues.includes(value)
          ? subsetValues.filter((v: string) => v !== value)
          : [...subsetValues, value];
      }

      onFilterChange({
        ...filterValues,
        [filterKey]: {
          ...currentFilterValue,
          [subsetKey]: newValues,
        },
      });
    },
    [filterValues, onFilterChange]
  );

  const getSelectedLabel = (filter: FilterConfig) => {
    const currentValue = filterValues[filter.key];
    const option = filter.options?.find(opt => opt.value === currentValue);
    return option?.label || filter.label;
  };

  /** 切换 tab */
  function handleTabChange(tab: any): void {
    if (!tabsFilter || tabsList.length <= 1) return;
    setActiveTab(tab.id);
    onFilterTabChange(tab.id);
  }
  return (
    <div className="flex space-x-2 mb-4 justify-between">
      {tabsFilter && tabsList.length > 0 && !tabsFilter.hidden && (
        <div className="flex space-x-2 flex-1 gap-2">
          {tabsList.map((tab: any) => (
            <div
              key={tab.id}
              className={`font-medium text-base text-[#FFFFFF] flex items-center h-9 cursor-pointer border-b-2 border-transparent ${activeTab === tab.id ? '!border-[#6E29F6]' : ''}`}
              style={{ minHeight: '2.25rem' }}
              onClick={() => handleTabChange(tab)}
            >
              {tab.label}
            </div>
          ))}
        </div>
      )}
      {searchFilter && (
        <div className="relative mx-w-[400px]">
          <Input
            type="text"
            placeholder="搜索内容"
            defaultValue={filterValues.keyword || ''}
            onChange={handleSearchChange}
            className="h-9 border border-[#334155] w-full  rounded-full pr-8 pl-8  text-white placeholder:text-[#CBD5E1] leading-8"
          />
          <span className="absolute start-4 top-[10px]  flex items-center justify-center">
            <Image
              src={searchIcon}
              alt="search"
              width={16}
              height={16}
              className="hover:brightness-150 transition-all duration-300"
            />
          </span>
        </div>
      )}
      <div className="flex space-x-2">
        {popoverFilters.map(filter => {
          const isOpen = openPopover === filter.key;
          const isSelect = filter.type === 'select';

          return (
            <Popover
              key={filter.key}
              open={isOpen}
              onOpenChange={open => {
                setOpenPopover(open ? filter.key : null);
              }}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="default"
                  className="relative h-9 px-4 bg-[#1E293B] border border-transparent hover:bg-[#1E293B] hover:border hover:border-[#9CA3AF] cursor-pointer group flex items-center text-white"
                >
                  {isSelect ? (
                    <>
                      <span className="w-[60px] truncatae font-['PingFang_SC'] font-medium text-sm leading-5 tracking-normal text-[#F1F5F9]">
                        {getSelectedLabel(filter)}
                      </span>
                      <Image src={chevronDownIcon} alt="chevron down" width={16} height={16} />
                    </>
                  ) : (
                    <>
                      <Image src={filterIcon} alt="filter" width={16} height={14} />
                      <span className="ml-2 font-['PingFang_SC'] font-medium text-sm leading-5 tracking-normal text-[#F1F5F9]">
                        {filter.label}
                      </span>
                      {(() => {
                        const count = getSubsetsSelectedCount(filterValues[filter.key] || {});
                        return count > 0 ? (
                          <span className="absolute right-[-8px] top-[-8px] flex items-center justify-center w-[16px] h-[16px] text-[10px] px-1 bg-[#6d28d9] text-[#F9FAFB] font-medium rounded-full">
                            {count}
                          </span>
                        ) : null;
                      })()}
                    </>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="end"
                className={cn(
                  'p-1 rounded-lg',
                  isSelect
                    ? 'w-[155px] bg-[#0F172A] border border-[#64748B]'
                    : 'w-[280px] bg-[#0a0a0a]'
                )}
                style={{ zIndex: 10002 }}
              >
                {isSelect ? (
                  <div className="gap-[3px]  flex flex-col">
                    {filter.options?.map(option => {
                      const isSelected = filterValues[filter.key] === option.value;
                      return (
                        <div
                          key={option.value}
                          className={cn(
                            'px-[10px] py-[7px] h-9 text-[#F9FAFB] cursor-pointer !rounded-lg',
                            'hover:bg-[#334155] hover:text-[#F9FAFB] overflow-hidden',
                            isSelected ? '!bg-[#334155] !text-[#F9FAFB]' : ''
                          )}
                          onClick={e => {
                            e.stopPropagation();
                            handleSelectChange(filter.key, option.value);
                          }}
                        >
                          {option.label}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <FilterSubsets
                    subsets={
                      filter.subsets?.filter(subset => {
                        if (activeTab && tabsFilter) {
                          const currentTab = tabsList.find((tab: any) => tab.id === activeTab);
                          if (currentTab?.value?.model_filter_subsets) {
                            return currentTab.value.model_filter_subsets.includes(subset.key);
                          }
                        }
                        return true;
                      }) || []
                    }
                    selectedValues={filterValues[filter.key] || {}}
                    onSubsetOptionClick={(subsetKey, value) => {
                      const subset = filter.subsets?.find(s => s.key === subsetKey);
                      handleSubsetChange(
                        filter.key,
                        subsetKey,
                        value,
                        subset?.singleSelect === true
                      );
                    }}
                  />
                )}
              </PopoverContent>
            </Popover>
          );
        })}
      </div>
    </div>
  );
}
