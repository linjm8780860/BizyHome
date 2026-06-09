'use client';

import React from 'react';
import Image from 'next/image';
import { Filter, Trash2, Eye, EyeClosed, Settings2, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FilterOptionsGroup } from '@/components/common/FilterOptions';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import VTooltip from '@/components/pc/models/vTooltip';
import iconamoonSearchLight from '@/assets/images/iconamoon--search-light.svg';
import { SubTabType, SUB_TABS } from './utils';

interface PublishedContentToolbarProps {
  type: 'published' | 'favorites';
  isOwner: boolean;
  activeSubTab: SubTabType;
  setActiveSubTab: (tab: SubTabType) => void;
  keyword: string;
  setKeyword: (val: string) => void;
  sort: string;
  setSort: (val: string) => void;
  sortOptions: { label: string; value: string }[];
  publicStatus: string;
  setPublicStatus: (val: string) => void;
  selectedModelTypes: string[];
  modelTypeOptions: { label: string; value: string }[];
  handleModelTypeClick: (val: string) => void;
  selectedBaseModels: string[];
  baseModelOptions: { label: string; value: string }[];
  handleBaseModelClick: (val: string) => void;
  hasDraft: boolean | '';
  handleHasDraftChange: (val: boolean) => void;
  setSelectedModelTypes: (val: string[]) => void;
  setSelectedBaseModels: (val: string[]) => void;
  setHasDraft: (val: boolean | '') => void;
  showBatch: boolean;
  setShowBatch: (val: boolean) => void;
  isSelectAll: boolean;
  handleSelectAll: (val: boolean) => void;
  selectedCount: number;
  deleteInBatches: () => void;
  batchUpdatePublic: (isPublic: boolean) => void;
  downloadInBatches?: () => void;
  isDownloading?: boolean;
}

export function PublishedContentToolbar({
  type,
  isOwner,
  activeSubTab,
  setActiveSubTab,
  keyword,
  setKeyword,
  sort,
  setSort,
  sortOptions,
  publicStatus,
  setPublicStatus,
  selectedModelTypes,
  modelTypeOptions,
  handleModelTypeClick,
  selectedBaseModels,
  baseModelOptions,
  handleBaseModelClick,
  hasDraft,
  handleHasDraftChange,
  setSelectedModelTypes,
  setSelectedBaseModels,
  setHasDraft,
  showBatch,
  setShowBatch,
  isSelectAll,
  handleSelectAll,
  selectedCount,
  deleteInBatches,
  batchUpdatePublic,
  downloadInBatches,
  isDownloading,
}: PublishedContentToolbarProps) {
  const isMcpTab = activeSubTab === 'mcp';
  const isCreationTab = activeSubTab === 'creation';

  return (
    <div className="flex items-center justify-between gap-4">
      {/* 左侧：二级 Tab */}
      <div className="flex items-center gap-0 border-b border-slate-700/50 overflow-x-auto no-scrollbar">
        {SUB_TABS.map(tab => (
          <button
            key={tab.value}
            className={cn(
              'px-4 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap',
              activeSubTab === tab.value ? 'text-white' : 'text-gray-400 hover:text-gray-200'
            )}
            onClick={() => setActiveSubTab(tab.value)}
          >
            {tab.label}
            {activeSubTab === tab.value && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-500" />
            )}
          </button>
        ))}
      </div>

      {/* 右侧：搜索框、排序、筛选 */}
      <div className="flex items-center gap-3">
        {/* 批量管理按钮 - 仅限 Owner */}
        {isOwner && type === 'published' && (
          <div className="flex items-center gap-2 mr-2">
            {!showBatch ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white"
                onClick={() => setShowBatch(true)}
              >
                <Settings2 className="w-4 h-4 mr-1.5" />
                管理
              </Button>
            ) : (
              <div className="flex items-center gap-3 bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg animate-in fade-in slide-in-from-right-2 duration-200">
                <div className="flex items-center gap-2 border-r border-slate-700 pr-3">
                  <Checkbox
                    id="selectAll"
                    checked={isSelectAll}
                    onCheckedChange={checked => handleSelectAll(!!checked)}
                  />
                  <Label htmlFor="selectAll" className="text-xs cursor-pointer select-none">
                    全选
                  </Label>
                </div>
                {selectedCount > 0 && (
                  <div className="flex items-center gap-1.5 animate-in zoom-in-95 duration-200">
                    {isCreationTab && (
                      <VTooltip content="批量下载">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="w-7 h-7 text-gray-400 hover:text-white hover:bg-white/10"
                          onClick={downloadInBatches}
                          disabled={isDownloading}
                        >
                          {isDownloading ? (
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-t-2 border-b-2 border-white"></div>
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      </VTooltip>
                    )}
                    <VTooltip content="批量删除">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-7 h-7 text-red-400 hover:text-red-300 hover:bg-red-400/10"
                        onClick={deleteInBatches}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </VTooltip>
                    {activeSubTab !== 'mcp' && (
                      <>
                        <VTooltip content="批量设为公开">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="w-7 h-7 text-green-400 hover:text-green-300 hover:bg-green-400/10"
                            onClick={() => batchUpdatePublic(true)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                        </VTooltip>
                        <VTooltip content="批量设为私有">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="w-7 h-7 text-gray-400 hover:text-gray-300 hover:bg-gray-400/10"
                            onClick={() => batchUpdatePublic(false)}
                          >
                            <EyeClosed className="w-3.5 h-3.5" />
                          </Button>
                        </VTooltip>
                      </>
                    )}
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-gray-400 hover:text-white text-xs"
                  onClick={() => setShowBatch(false)}
                >
                  取消
                </Button>
              </div>
            )}
          </div>
        )}

        {/* 搜索框 */}
        <div className="relative w-48 lg:w-64">
          <Image
            className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60"
            src={iconamoonSearchLight}
            alt="search"
            width={16}
            height={16}
          />
          <Input
            type="text"
            placeholder="搜索内容"
            className="pl-9 pr-4 py-2 bg-slate-900 text-white rounded-lg w-full border-slate-700 h-9 text-sm"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
          />
        </div>

        {/* 公开状态筛选 */}
        {isOwner && type === 'published' && !isCreationTab && (
          <div className="bg-slate-900 rounded">
            <Select value={publicStatus} onValueChange={setPublicStatus}>
              <SelectTrigger className="w-[110px] h-9 text-sm bg-slate-900 border-slate-700">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent className="bg-slate-950 border border-slate-600">
                <SelectItem className="focus:bg-slate-700" value="all">
                  全部状态
                </SelectItem>
                <SelectItem className="focus:bg-slate-700" value="public">
                  公开
                </SelectItem>
                <SelectItem className="focus:bg-slate-700" value="private">
                  仅自己可见
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* 排序下拉框 */}
        <div className="bg-slate-900 rounded">
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[100px] h-9 text-sm bg-slate-900 border-slate-700">
              <SelectValue placeholder="排序" />
            </SelectTrigger>
            <SelectContent className="bg-slate-950 border border-slate-600">
              {sortOptions.map(option => (
                <SelectItem key={option.value} className="focus:bg-slate-700" value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 筛选按钮 */}
        {!isMcpTab &&
          !isCreationTab &&
          (modelTypeOptions.length > 0 ||
            baseModelOptions.length > 0 ||
            activeSubTab === 'workflow') && (
            <Popover>
              <PopoverTrigger asChild>
                <Button className="h-9 text-sm bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-700">
                  <Filter className="w-4 h-4 mr-2" />
                  筛选
                  {(selectedModelTypes.length > 0 ||
                    selectedBaseModels.length > 0 ||
                    hasDraft !== '') && (
                    <span className="ml-1 px-1.5 py-0.5 bg-purple-600 rounded-full text-xs">
                      {selectedModelTypes.length +
                        selectedBaseModels.length +
                        (hasDraft !== '' ? 1 : 0)}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="end"
                avoidCollisions={false}
                sideOffset={8}
                className="w-[280px] max-h-[280px] overflow-y-auto scrollbar-custom z-[100] text-xs bg-slate-900 border-slate-700"
              >
                {modelTypeOptions.length > 0 && (
                  <FilterOptionsGroup
                    title="模型类型"
                    options={modelTypeOptions}
                    selectedValues={selectedModelTypes}
                    singleSelect={false}
                    onOptionClick={handleModelTypeClick}
                    showSearch={false}
                    className="p-0 mb-3"
                  />
                )}
                {baseModelOptions.length > 0 && (
                  <FilterOptionsGroup
                    title="基础模型"
                    options={baseModelOptions}
                    selectedValues={selectedBaseModels}
                    singleSelect={false}
                    onOptionClick={handleBaseModelClick}
                    showSearch={true}
                    className="p-0 mb-3"
                  />
                )}
                {activeSubTab === 'workflow' && (
                  <>
                    <div className="border-t border-slate-700 mb-3" />
                    <FilterOptionsGroup
                      title="可在线运行"
                      options={[
                        { value: 'true', label: '已验证' },
                        { value: 'false', label: '未验证' },
                      ]}
                      selectedValues={
                        hasDraft === true ? ['true'] : hasDraft === false ? ['false'] : []
                      }
                      singleSelect={true}
                      onOptionClick={value => handleHasDraftChange(value === 'true')}
                      showSearch={false}
                      className="p-0"
                    />
                  </>
                )}

                {(selectedModelTypes.length > 0 ||
                  selectedBaseModels.length > 0 ||
                  hasDraft !== '') && (
                  <button
                    className="mt-3 w-full py-1.5 text-xs text-gray-400 hover:text-white transition-colors border-t border-slate-700 pt-3"
                    onClick={() => {
                      setSelectedModelTypes([]);
                      setSelectedBaseModels([]);
                      setHasDraft('');
                    }}
                  >
                    清除筛选
                  </button>
                )}
              </PopoverContent>
            </Popover>
          )}
      </div>
    </div>
  );
}
