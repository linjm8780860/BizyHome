'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { clientFetch } from '@/utils/clientFetch';
import { Switch } from '@/components/ui/switch';
import { useQueueStore } from '@/store/queueStore';
import VTooltip from '@/components/pc/models/vTooltip';
import { cn } from '@/lib/utils';
import { isLoginPermit } from '@/utils/utils';

interface LineInfo {
  id?: string | number;
  name: string;
  crowding?: number;
}

interface DraftLinesResponse {
  share?: LineInfo[];
  on_demand?: LineInfo[];
}

// 获取拥挤度对应的颜色
const getCrowdingClass = (crowding?: number): string => {
  if (crowding === undefined || crowding === null) return 'bg-green-600';
  if (crowding < 1) return 'bg-green-600';
  if (crowding < 5) return 'bg-orange-500';
  return 'bg-red-600';
};

export default function McpQueueSelector() {
  const type = 'MCP_OPENAPI'; // MCP专用的type
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [queueData, setQueueData] = useState<DraftLinesResponse | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    selectShareQueue,
    toggleAutoMode,
    selectOnDemandQueue,
    loadFromStorage,
    getQueueData,
    initializeQueue,
  } = useQueueStore();

  // 订阅整个 selections 对象
  const selections = useQueueStore(state => state.selections);
  const selection = selections[type] || { queueType: 'share' as const, autoMode: true };

  // 客户端挂载检测和初始化
  useEffect(() => {
    setMounted(true);
    isLoginPermit(() => initializeQueue(type), false);
  }, [initializeQueue]);

  // 加载队列数据
  const loadQueueData = async () => {
    if (dataLoading) return;

    // 如果 store 中已有数据，使用缓存数据
    const cachedData = getQueueData(type);
    if (cachedData) {
      setQueueData(cachedData);
      return;
    }

    setDataLoading(true);
    try {
      const res: any = await clientFetch('/w/v1/webapp/task/openapi/backends');
      const payload = (res && res.data) || res;
      setQueueData(payload as DraftLinesResponse);
    } catch (err: any) {
      console.error('Failed to load MCP queue data:', err);
    } finally {
      setDataLoading(false);
    }
  };

  // 处理下拉按钮点击
  const handleDropdownClick = () => {
    if (!isDropdownOpen && !queueData) {
      isLoginPermit(() => loadQueueData(), false);
    }
    setIsDropdownOpen(!isDropdownOpen);
  };

  // 点击外部关闭下拉框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  // 从localStorage加载选择状态
  useEffect(() => {
    loadFromStorage(type);
  }, [loadFromStorage]);

  // 默认选中共享队列
  useEffect(() => {
    const hasSelection =
      selection.queueType === 'share' ||
      (selection.queueType === 'on_demand' && (selection.autoMode || !!selection.queueId));
    if (!hasSelection) {
      selectShareQueue(type);
    }
  }, [selection.queueType, selection.autoMode, selection.queueId, selectShareQueue]);

  // 优先使用 store 中的缓存数据
  const storeQueueData = getQueueData(type);
  const activeQueueData = storeQueueData || queueData;

  const shareList = activeQueueData?.share || [];
  const onDemandList = activeQueueData?.on_demand || [];
  const hasOnDemand = activeQueueData?.on_demand !== undefined;

  // 获取当前选中的队列名称
  const getCurrentQueueName = () => {
    if (!mounted) {
      return '队列选择';
    }

    if (selection.queueType === 'share') {
      const shareName = shareList.length > 0 ? shareList[0].name : '共享队列';
      return shareName;
    } else if (selection.queueType === 'on_demand') {
      if (selection.autoMode) {
        return '专属Auto';
      } else {
        const selectedQueue = onDemandList.find((item: any) => item.id === selection.queueId);
        if (selectedQueue) {
          return selectedQueue.name.length > 10
            ? selectedQueue.name.substring(0, 8) + '...'
            : selectedQueue.name;
        }
      }
    }
    return '共享队列';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* 选择按钮 */}
      <button
        onClick={handleDropdownClick}
        className="flex items-center gap-1 px-2 py-1 bg-slate-800/60 hover:bg-slate-700/60 rounded text-xs text-slate-300 transition-colors border border-slate-600"
      >
        <span className="truncate max-w-[100px]">{getCurrentQueueName()}</span>
        <ChevronDown
          className={cn('w-3 h-3 transition-transform duration-200 flex-shrink-0', {
            'rotate-180': isDropdownOpen,
          })}
        />
      </button>

      {/* 下拉菜单 */}
      {isDropdownOpen && (
        <div className="absolute right-0 top-full mt-2 bg-[#232734] border border-[#35394a] rounded-md shadow-xl z-50 overflow-hidden min-w-[280px]">
          {dataLoading ? (
            <div className="px-3 py-4 text-xs text-slate-400 text-center">加载中...</div>
          ) : (
            <div className="max-h-60 overflow-y-auto scrollbar-custom">
              {/* 共享队列 */}
              <div className="p-3">
                <div className="text-xs text-slate-400 mb-2">共享</div>
                <div className="space-y-1">
                  {shareList.length === 0 ? (
                    <div className="text-xs text-slate-500">暂无共享队列</div>
                  ) : (
                    shareList.map((item: any, idx: number) => (
                      <div
                        key={`share-${idx}-${item.name}`}
                        className={cn(
                          'flex items-center justify-between px-2 py-2 rounded cursor-pointer transition-colors',
                          selection.queueType === 'share'
                            ? 'bg-[#8256e0]/80 border border-[#8256e0]'
                            : 'bg-[#2b3448]/60 hover:bg-[#2b3448]'
                        )}
                        onClick={() => {
                          selectShareQueue(type);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-block w-2 h-2 rounded-full ${getCrowdingClass(item.crowding)}`}
                          />
                          <div className="text-xs text-white">{item.name}</div>
                        </div>
                        <span className="text-xs text-slate-400">{item.crowding}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* 专属队列 */}
              <div className="border-t border-[#35394a] p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-slate-400">专属</div>
                  {hasOnDemand && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Auto</span>
                      <Switch
                        checked={selection.queueType === 'on_demand' && selection.autoMode}
                        onCheckedChange={checked => {
                          toggleAutoMode(type, checked);
                          if (!checked) setIsDropdownOpen(false);
                        }}
                        className="scale-75 data-[state=checked]:bg-[#8256e0] data-[state=unchecked]:bg-slate-600"
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  {!hasOnDemand ? (
                    <VTooltip content="获取专属队列" side="top" align="start">
                      <div
                        onClick={e => {
                          e.stopPropagation();
                          isLoginPermit(() => {
                            window.open('/user/instances', '_blank');
                            setIsDropdownOpen(false);
                          });
                        }}
                        className="flex items-center gap-2 px-2 py-2 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer rounded"
                      >
                        <span>点击获取专属实例</span>
                        <HelpCircle className="w-3 h-3 flex-shrink-0" />
                      </div>
                    </VTooltip>
                  ) : onDemandList.length === 0 && !selection.autoMode ? (
                    <div className="text-xs text-slate-500">暂无专属队列</div>
                  ) : (
                    onDemandList.map((item: any) => (
                      <div
                        key={String(item.id || item.name)}
                        className={cn(
                          'flex items-center justify-between px-2 py-2 rounded cursor-pointer transition-colors',
                          selection.queueType === 'on_demand' &&
                            !selection.autoMode &&
                            selection.queueId === item.id
                            ? 'bg-[#8256e0]/80 border border-[#8256e0]'
                            : 'bg-[#2b3448]/60 hover:bg-[#2b3448]',
                          selection.queueType === 'on_demand' && selection.autoMode
                            ? 'opacity-50 pointer-events-none'
                            : ''
                        )}
                        onClick={() => {
                          if (selection.queueType === 'on_demand' && selection.autoMode) return;
                          selectOnDemandQueue(type, item.id!);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className={`inline-block w-2 h-2 rounded-full ${getCrowdingClass(item.crowding)} flex-shrink-0`}
                          />
                          <VTooltip content={item.name}>
                            <div className="text-xs text-white truncate">{item.name}</div>
                          </VTooltip>
                        </div>
                        <span className="text-xs text-slate-400">{item.crowding}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
