'use client';

import React, { useState, useRef, useEffect } from 'react';
// import { Button } from '@/components/ui/button';
import { Play, ChevronDown, HelpCircle } from 'lucide-react';
import { clientFetch } from '@/utils/clientFetch';
import { Switch } from '@/components/ui/switch';
import { useQueueStore } from '@/store/queueStore';
import VTooltip from '@/components/pc/models/vTooltip';
import { cn } from '@/lib/utils';
import { isLoginPermit } from '@/utils/utils';
import { useErrorTourStore } from '@/store/errorToorStore';
// import { isLoginPermit } from '@/utils/utils';

type LineType = 'WEBAPP' | 'ONLINE_COMFYUI';

interface LineInfo {
  id?: string | number;
  name: string;
  crowding?: number;
}

interface DraftLinesResponse {
  share?: LineInfo[];
  on_demand?: LineInfo[];
}

interface RunWithQueueButtonProps {
  onRun: () => void | Promise<void>;
  disabled?: boolean;
  className?: string;
  type?: LineType;
  loadingTime?: number;
  variant?: 'default' | 'rounded'; // 新增样式变体
  dropdownDirection?: 'up' | 'down'; // 新增下拉方向控制
}

const getCrowdingClass = (crowding?: number): string => {
  if (crowding === undefined || crowding === null) return 'bg-green-600';
  if (crowding < 1) return 'bg-green-600';
  if (crowding < 5) return 'bg-orange-500';
  return 'bg-red-600';
};

const RunWithQueueButton: React.FC<RunWithQueueButtonProps> = ({
  onRun,
  disabled = false,
  className,
  type = 'WEBAPP',
  loadingTime = 1500,
  variant = 'default',
  dropdownDirection = 'up',
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [queueData, setQueueData] = useState<DraftLinesResponse | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // 是否点击了运行
  const { setIsTriggeredByRun } = useErrorTourStore();

  const {
    getSelection,
    selectShareQueue,
    toggleAutoMode,
    selectOnDemandQueue,
    loadFromStorage,
    getQueueData,
    initializeQueue,
  } = useQueueStore();

  const selection = getSelection(type);

  // 客户端挂载检测和初始化
  useEffect(() => {
    setMounted(true);
    // 只有在已登录状态下才自动初始化队列数据，这里通过 false 实参避免在页面初次无操作加载时引发弹窗
    isLoginPermit(() => {
      initializeQueue(type);
    }, false);
  }, [type, initializeQueue]);

  // 加载队列数据（仅在下拉框打开且没有缓存数据时调用）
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
      const apiUrl =
        type === 'ONLINE_COMFYUI' ? '/w/v1/comfy/draft/backends' : '/w/v1/webapp/backends';
      const res: any = await clientFetch(apiUrl);
      const payload = (res && res.data) || res;
      setQueueData(payload as DraftLinesResponse);
    } catch (err: any) {
      console.error('Failed to load queue data:', err);
    } finally {
      setDataLoading(false);
    }
  };

  // 处理运行按钮点击
  const handleRunClick = async () => {
    isLoginPermit(async () => {
      if (isLoading || disabled) return;

      setIsLoading(true);
      setIsDropdownOpen(false); // 运行时关闭下拉菜单
      // 设置点击了运行按钮状态
      setIsTriggeredByRun(true);
      try {
        await onRun();
      } catch (error) {
        console.error('Run button click error:', error);
      } finally {
        setTimeout(() => {
          setIsLoading(false);
        }, loadingTime);
      }
    });
  };

  // 处理下拉按钮点击
  const handleDropdownClick = () => {
    if (!isDropdownOpen && !queueData) {
      isLoginPermit(() => {
        loadQueueData();
      }, false);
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
  }, [type, loadFromStorage]);

  // 默认选中共享队列
  useEffect(() => {
    const hasSelection =
      selection.queueType === 'share' ||
      (selection.queueType === 'on_demand' && (selection.autoMode || !!selection.queueId));
    if (!hasSelection) {
      selectShareQueue(type);
    }
  }, [selection.queueType, selection.autoMode, selection.queueId, selectShareQueue, type]);

  // 优先使用 store 中的缓存数据，再使用本地状态
  const storeQueueData = getQueueData(type);
  const activeQueueData = storeQueueData || queueData;

  const shareList = activeQueueData?.share || [];
  const onDemandList = activeQueueData?.on_demand || [];
  const hasOnDemand = activeQueueData?.on_demand !== undefined;

  // 获取当前选中的队列名称
  const getCurrentQueueName = () => {
    // 在客户端挂载前，显示加载状态，避免hydration错误
    if (!mounted) {
      return '队列选择';
    }

    if (selection.queueType === 'share') {
      const shareName = shareList.length > 0 ? shareList[0].name : '共享队列';
      // 简化显示名称
      return shareName;
    } else if (selection.queueType === 'on_demand') {
      if (selection.autoMode) {
        return '专属Auto';
      } else {
        const selectedQueue = onDemandList.find((item: any) => item.id === selection.queueId);
        if (selectedQueue) {
          // 简化显示名称，只显示核心部分
          return selectedQueue.name.length > 10
            ? selectedQueue.name.substring(0, 8) + '...'
            : selectedQueue.name;
        }
      }
    }
    return '共享队列';
  };

  // 渲染运行按钮图标
  const renderRunIcon = () => {
    if (isLoading) {
      return (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
      );
    }
    return <Play className="w-4 h-4" />;
  };

  // 根据变体获取样式
  const getButtonStyles = () => {
    const baseColors =
      variant === 'rounded'
        ? 'bg-purple-700 hover:bg-purple-600'
        : 'bg-[#6E29F6] hover:bg-[#6E29F6]/80';

    const borderColor = variant === 'rounded' ? 'border-purple-600' : 'border-[#5A21D1]';
    const dividerColor = variant === 'rounded' ? 'bg-purple-600' : 'bg-[#5A21D1]';

    const roundedStyle = variant === 'rounded' ? 'rounded-full' : '';

    return { baseColors, borderColor, dividerColor, roundedStyle };
  };

  const { baseColors, borderColor, dividerColor } = getButtonStyles();

  return (
    <div
      className={cn(
        'relative h-10',
        className?.includes('flex-1') ? 'w-[320px] flex-shrink-0' : 'w-[200px] flex-shrink-0',
        className
      )}
      ref={dropdownRef}
    >
      {/* 统一的按钮容器 */}
      <div
        className={cn(
          className?.includes('flex-1')
            ? 'grid grid-cols-[2fr_1px_1fr] h-full text-white overflow-hidden border w-full'
            : 'grid grid-cols-[1fr_1px_1.4fr] h-full text-white overflow-hidden border w-full',
          baseColors,
          borderColor,
          variant === 'rounded' ? 'rounded-full' : 'rounded-md'
        )}
      >
        {/* 主运行区域 */}
        <button
          onClick={handleRunClick}
          disabled={disabled || isLoading}
          className={cn(
            'min-w-0 flex items-center justify-center gap-2 px-3 text-sm hover:bg-black/10 transition-colors',
            (disabled || isLoading) && 'opacity-50 cursor-not-allowed'
          )}
        >
          {renderRunIcon()}
          运行
        </button>

        {/* 竖线分隔符 */}
        <div className={cn('w-px self-stretch', dividerColor)} />

        {/* 下拉选择区域 */}
        <button
          onClick={handleDropdownClick}
          disabled={disabled || isLoading}
          className={cn(
            'min-w-0 flex items-center gap-2 px-3 hover:bg-black/10 transition-colors',
            (disabled || isLoading) && 'opacity-50 cursor-not-allowed'
          )}
        >
          <div className="flex items-center justify-center gap-1 flex-1 min-w-0">
            <div className="text-center text-xs truncate flex-1 min-w-0">
              {getCurrentQueueName()}
            </div>
          </div>
          <ChevronDown
            className={cn('w-4 h-4 transition-transform duration-200 flex-shrink-0', {
              'rotate-180': isDropdownOpen,
            })}
          />
        </button>
      </div>

      {/* 下拉菜单 */}
      {isDropdownOpen && (
        <div
          className={cn(
            'absolute left-0 right-0 bg-[#232734] border border-[#35394a] rounded-md shadow-xl z-50 overflow-hidden min-w-[280px]',
            dropdownDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
          )}
        >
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
                          // if (!checked) setIsDropdownOpen(false);
                        }}
                        className="scale-75 data-[state=checked]:bg-[#8256e0] data-[state=unchecked]:bg-slate-600"
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  {!hasOnDemand ? (
                    // 没有专属队列时的提示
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
};

export default RunWithQueueButton;
