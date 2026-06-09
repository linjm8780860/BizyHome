'use client';

import React, { useState, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import Image from 'next/image';
import iconamoonSearchLight from '@/assets/images/iconamoon--search-light.svg';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import MasonryGrid from '@/components/pc/creation/MasonryGrid';
import { debounce } from '@/utils/utils';
import { usePageStore } from '@/store/usePageStore';
import { useSearchParams } from 'next/navigation';
import CreationDetail from '@/components/creations/CreationDetail';
import type { Creation } from '@/types/creations';
import type { SsrFetchError } from '@/lib/ssrFetch';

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
  const PAGE_NAME = 'creation';
  const cachedData = getCachedData(PAGE_NAME);

  const [keyword, setKeyword] = useState(cachedData?.keyword || '');
  const [sort, setSort] = useState(cachedData?.sort || 'recommended');

  const [tempKeyword, setTempKeyword] = useState(keyword);

  const handleSearch = useCallback(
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
  };

  return (
    <div className="flex flex-col h-full bg-transparent text-white overflow-hidden">
      <div className="mb-4 space-y-4 pt-4">
        <div className="flex flex-wrap items-center gap-4 pl-4 pr-8 w-full box-border">
          <div className="flex items-center flex-1">
            <h3 className="font-bold text-xl pr-6 text-white">作品广场</h3>

            <div className="relative flex-1">
              <Input
                value={tempKeyword}
                onChange={e => onSearchChange(e.target.value)}
                placeholder="搜索灵感..."
                className="pl-8 pr-4 py-2 bg-slate-900 text-white rounded-full w-[70%] min-w-[300px] border-slate-700"
              />
              <Image
                className="absolute left-3 top-1/2 -translate-y-1/2"
                src={iconamoonSearchLight}
                alt="search"
                width={20}
                height={20}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-900 py-[2px] rounded">
              <Select value={sort} onValueChange={handleSortChange}>
                <SelectTrigger className="w-[110px] text-gray-300">
                  <SelectValue placeholder="排序" />
                </SelectTrigger>
                <SelectContent className="bg-slate-950 border border-slate-600">
                  <SelectItem className="focus:bg-slate-700" value="recommended">
                    推荐
                  </SelectItem>
                  <SelectItem className="focus:bg-slate-700" value="hottest">
                    最热
                  </SelectItem>
                  <SelectItem className="focus:bg-slate-700" value="newest">
                    最近
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative">
        <div className="absolute inset-x-4 inset-y-0">
          <MasonryGrid keyword={keyword} sort={sort} />
        </div>
      </div>

      {creationId && (
        <div className="fixed inset-0 z-[100] bg-[#020617] animate-in fade-in duration-300">
          <CreationDetail
            id={Number(creationId)}
            isModal={true}
            initialCreation={creationId === initialCreationId ? initialCreation : undefined}
            initialError={creationId === initialCreationId ? initialError : undefined}
          />
        </div>
      )}
    </div>
  );
}
