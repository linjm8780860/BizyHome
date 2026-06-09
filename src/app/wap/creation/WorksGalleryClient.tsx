'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import HomeHead from '@/components/wap/homeHead';
import WapMasonryGrid from './components/WapMasonryGrid';
import WapCreationDetail from './components/WapCreationDetail';
import { debounce } from '@/utils/utils';
import { usePageStore } from '@/store/usePageStore';
import type { Creation } from '@/types/creations';
import type { SsrFetchError } from '@/lib/ssrFetch';
import { ChevronDown, Search } from 'lucide-react';

interface WorksGalleryClientProps {
  initialCreationId?: string;
  initialCreation?: Creation | null;
  initialError?: SsrFetchError;
}

export default function WorksGalleryClient({
  initialCreationId,
  initialCreation,
  initialError,
}: WorksGalleryClientProps) {
  const searchParams = useSearchParams();
  const creationId = searchParams.get('creationId');

  const { getCachedData, updatePageCache } = usePageStore();
  const PAGE_NAME = 'wap-creation';
  const cachedData = getCachedData(PAGE_NAME);

  const [keyword, setKeyword] = useState(cachedData?.keyword || '');
  const [sort, setSort] = useState(cachedData?.sort || 'recommended');
  const [tempKeyword, setTempKeyword] = useState(keyword);
  const [isSortOpen, setIsSortOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // 防抖搜索
  const handleSearch = useMemo(
    () =>
      debounce((value: string) => {
        setKeyword(value);
        updatePageCache(PAGE_NAME, { keyword: value });
      }, 500),
    [updatePageCache]
  );

  const onSearchChange = (value: string) => {
    setTempKeyword(value);
    handleSearch(value);
  };

  const handleSortChange = (value: string) => {
    setSort(value);
    updatePageCache(PAGE_NAME, { sort: value });
    setIsSortOpen(false);
  };

  // 点击外部关闭下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sortLabelMap: Record<string, string> = {
    recommended: '推荐',
    hottest: '最热',
    newest: '最近',
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#020617] text-white overflow-hidden">
      {/* 顶部导航 */}
      <HomeHead />

      {/* 搜索与过滤栏 - 高度 96px */}
      <div className="flex flex-col px-4 py-3 justify-center border-b border-slate-800 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-bold text-xl text-white">作品广场</h1>
        </div>

        <div className="flex items-center justify-between gap-3">
          {/* 搜索框 */}
          <div className="relative flex-1">
            <input
              type="text"
              value={tempKeyword}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="搜索灵感..."
              className="w-full h-9 pl-9 pr-4 bg-slate-900 border border-slate-700 text-slate-200 placeholder-slate-500 rounded-full text-sm focus:outline-none focus:border-purple-500 transition-colors"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          </div>

          {/* 自定义移动端下拉筛选 */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsSortOpen(prev => !prev)}
              className="flex items-center justify-between h-9 px-3 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-lg text-xs font-medium transition-all gap-1.5 border border-slate-700"
            >
              <span>{sortLabelMap[sort]}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isSortOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isSortOpen && (
              <div className="absolute right-0 mt-1.5 w-24 bg-slate-900 border border-slate-700 rounded-lg shadow-xl z-50 py-1 animate-in fade-in slide-in-from-top-2 duration-150">
                {Object.entries(sortLabelMap).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => handleSortChange(key)}
                    className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                      sort === key
                        ? 'text-purple-400 bg-slate-800/80 font-medium'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 瀑布流列表区域 */}
      <div className="flex-1 min-h-0 relative bg-[#0d0d0d]">
        <WapMasonryGrid keyword={keyword} sort={sort} pageName={PAGE_NAME} />
      </div>

      {/* 作品详情抽屉/全屏页 */}
      {creationId && (
        <div className="fixed inset-0 z-50 bg-[#020617] animate-in slide-in-from-bottom duration-300">
          <WapCreationDetail
            id={Number(creationId)}
            initialCreation={creationId === initialCreationId ? initialCreation : undefined}
            initialError={creationId === initialCreationId ? initialError : undefined}
          />
        </div>
      )}
    </div>
  );
}
