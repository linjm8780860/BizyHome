'use client';

import React from 'react';
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Filter } from 'lucide-react';
import iconamoonSearchLight from '@/assets/images/iconamoon--search-light.svg';

interface SearchAndFilterProps {
  // 搜索相关
  keyword: string;
  onKeywordChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  searchPlaceholder?: string;

  // 排序相关
  sort: string;
  onSortChange: (sort: string) => void;
  pageName: string;

  // 筛选相关
  modelTypes: string[];
  selectedModelTypes: string[];
  onModelTypeClick: (modelType: string) => void;

  baseModels: { label: string; value: string }[];
  selectedBaseModels: string[];
  onBaseModelChange: (value: string) => void;

  hasDraft: string | boolean | null;
  onHasDraftChange: (value: string | boolean) => void;

  // 批量操作状态
  showBatch?: boolean;
}

export default function SearchAndFilter({
  keyword,
  onKeywordChange,
  searchPlaceholder = '搜索内容...',
  sort,
  onSortChange,
  pageName,
  modelTypes,
  selectedModelTypes,
  onModelTypeClick,
  baseModels,
  selectedBaseModels,
  onBaseModelChange,
  hasDraft,
  onHasDraftChange,
  showBatch = false,
}: SearchAndFilterProps) {
  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center gap-4 pr-4">
        <div className="flex items-center flex-1">
          <h3 className="font-bold text-xl w-32">模型列表</h3>
          <div className={`relative flex-1 ${showBatch ? 'opacity-50 pointer-events-none' : ''}`}>
            <Input
              type="text"
              placeholder={searchPlaceholder}
              className="pl-8 pr-4 py-2 bg-slate-900 text-white rounded-full w-[70%] min-w-[300px]"
              value={keyword}
              onChange={onKeywordChange}
              disabled={showBatch}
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
          <div
            className={`bg-slate-900 py-[2px] rounded ${showBatch ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <Select value={sort} onValueChange={onSortChange} disabled={showBatch}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="排序" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Recently">最近</SelectItem>
                {pageName !== 'official' && pageName !== 'workflows' && (
                  <SelectItem value="Most Used">最多使用</SelectItem>
                )}
                <SelectItem value="Most Forked">最多收藏</SelectItem>
                {(pageName === 'official' || pageName === 'workflows') && (
                  <SelectItem value="Most Downloaded">最多下载</SelectItem>
                )}
                <SelectItem value="Most Liked">最多点赞</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div
            className={`bg-slate-900 rounded box-border border border-slate-800 ${showBatch ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  className="h-9 text-sm bg-slate-900 hover:bg-slate-900 text-slate-100"
                  disabled={showBatch}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  筛选
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[17.5rem] z-10 text-xs">
                {(pageName === 'models' || pageName === 'my' || pageName === 'my_fork') && (
                  <>
                    <div className="text-sm font-bold mb-2">模型类型</div>
                    <div className="flex gap-1 flex-wrap">
                      {modelTypes.map((modelType, i) => (
                        <div
                          key={i}
                          className={`px-2 py-1 cursor-pointer rounded-md ${
                            selectedModelTypes.includes(modelType)
                              ? 'bg-[#6E29F6]'
                              : 'hover:bg-slate-700'
                          }`}
                          onClick={() => onModelTypeClick(modelType)}
                        >
                          {modelType}
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <div className="text-sm font-bold my-4">基础模型</div>
                <div className="flex gap-1 flex-wrap">
                  {baseModels.map((baseModel, i) => (
                    <div
                      key={i}
                      className={`px-2 py-1 cursor-pointer rounded-md ${
                        selectedBaseModels.includes(baseModel.value)
                          ? 'bg-[#6E29F6]'
                          : 'hover:bg-slate-700'
                      }`}
                      onClick={() => onBaseModelChange(baseModel.value)}
                    >
                      {baseModel.label}
                    </div>
                  ))}
                </div>
                {pageName === 'workflows' && (
                  <>
                    <div className="text-sm font-bold my-4">可在线运行</div>
                    <div className="flex gap-1 flex-wrap">
                      <div
                        className={`px-2 py-1 cursor-pointer rounded-md ${
                          hasDraft === true ? 'bg-[#6E29F6]' : 'hover:bg-slate-700'
                        }`}
                        onClick={() => onHasDraftChange(true)}
                      >
                        已验证
                      </div>
                      <div
                        className={`px-2 py-1 cursor-pointer rounded-md ${
                          hasDraft === false ? 'bg-[#6E29F6]' : 'hover:bg-slate-700'
                        }`}
                        onClick={() => onHasDraftChange(false)}
                      >
                        未验证
                      </div>
                    </div>
                  </>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>
    </div>
  );
}
