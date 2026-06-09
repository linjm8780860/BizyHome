'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { Switch } from '@/components/ui/switch';
import { useQueueStore } from '@/store/queueStore';
import VTooltip from '@/components/pc/models/vTooltip';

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

interface LineSwitcherDrawerProps {
  isOpen: boolean;
  type?: LineType;
}

const getCrowdingClass = (crowding?: number): string => {
  // 如果没有crowding字段，默认为绿色（不拥挤）
  if (crowding === undefined || crowding === null) return 'bg-green-600';
  if (crowding < 1) return 'bg-green-600';
  if (crowding < 5) return 'bg-orange-500';
  return 'bg-red-600';
};

const LineSwitcherDrawer: React.FC<LineSwitcherDrawerProps> = ({ isOpen, type }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DraftLinesResponse | null>(null);

  const { getSelection, selectShareQueue, toggleAutoMode, selectOnDemandQueue, loadFromStorage } =
    useQueueStore();

  const selection = getSelection(type || 'WEBAPP');

  useEffect(() => {
    if (!isOpen) return;
    let aborted = false;
    setLoading(true);
    setError(null);

    // 根据type选择不同的接口
    const apiUrl =
      type === 'ONLINE_COMFYUI' ? '/w/v1/comfy/draft/backends' : '/w/v1/webapp/backends';

    clientFetch(apiUrl)
      .then((res: any) => {
        if (aborted) return;
        // 后端统一响应结构约定：res.data 才是业务数据
        const payload = (res && res.data) || res;
        setData(payload as DraftLinesResponse);
      })
      .catch((err: any) => {
        if (aborted) return;
        setError(err?.message || '加载失败');
      })
      .finally(() => {
        if (aborted) return;
        setLoading(false);
      });
    return () => {
      aborted = true;
    };
  }, [isOpen, type]);

  const shareList = useMemo(() => data?.share || [], [data]);
  const onDemandList = useMemo(() => data?.on_demand || [], [data]);
  const hasOnDemand = useMemo(() => data?.on_demand !== undefined, [data]);

  // 从localStorage加载选择状态
  useEffect(() => {
    if (type) {
      loadFromStorage(type);
    }
  }, [type, loadFromStorage]);

  // 若没有任何选中状态，默认选中共享队列
  useEffect(() => {
    if (!isOpen) return;
    const hasSelection =
      selection.queueType === 'share' ||
      (selection.queueType === 'on_demand' && (selection.autoMode || !!selection.queueId));
    if (!hasSelection) {
      selectShareQueue(type || 'WEBAPP');
    }
  }, [isOpen, selection.queueType, selection.autoMode, selection.queueId, selectShareQueue, type]);

  return (
    <div
      className={
        'absolute w-40 rounded-md border bg-popover text-popover-foreground shadow-md z-50'
      }
      style={{
        top: 0,
        right: '100%',
        marginRight: '8px',
        transform: isOpen ? 'translateX(0)' : 'translateX(8px)',
        transition: 'transform 200ms ease, opacity 200ms ease',
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? 'auto' : 'none',
        boxShadow: '0 10px 15px -3px rgba(0,0,0,.1), 0 4px 6px -4px rgba(0,0,0,.1)',
      }}
    >
      <div className="p-3 space-y-4 overflow-auto max-h-[60vh]">
        {loading && <div className="text-xs text-slate-400">加载中...</div>}
        {error && <div className="text-xs text-red-500">{error}</div>}

        {!loading && !error && (
          <>
            <div>
              <div className="text-xs text-slate-400 mb-2">共享</div>
              <div className="space-y-2">
                {shareList.length === 0 && (
                  <div className="text-xs text-slate-500">暂无共享队列</div>
                )}
                {shareList.map((item, idx) => (
                  <div
                    key={`share-${idx}-${item.name}`}
                    className={`flex items-center justify-between px-2 py-2 rounded cursor-pointer transition-colors ${
                      selection.queueType === 'share'
                        ? 'bg-blue-600/80 border border-blue-500'
                        : 'bg-slate-800/60 hover:bg-slate-700/60'
                    }`}
                    onClick={() => selectShareQueue(type || 'WEBAPP')}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${getCrowdingClass(item.crowding)}`}
                      />
                      <div className="text-xs text-white">{item.name}</div>
                    </div>
                    <span className="text-xs text-slate-400">{item.crowding}</span>
                  </div>
                ))}
              </div>
            </div>

            {hasOnDemand && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-slate-400">专属</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Auto</span>
                    <Switch
                      checked={selection.queueType === 'on_demand' && selection.autoMode}
                      onCheckedChange={checked => toggleAutoMode(type || 'WEBAPP', checked)}
                      className="scale-75 data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-slate-600"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  {/* 专属队列列表 */}
                  {onDemandList.length === 0 && !selection.autoMode && (
                    <div className="text-xs text-slate-500">暂无专属队列</div>
                  )}
                  {onDemandList.map(item => (
                    <div
                      key={String(item.id || item.name)}
                      className={`flex items-center justify-between px-2 py-2 rounded cursor-pointer transition-colors ${
                        selection.queueType === 'on_demand' &&
                        !selection.autoMode &&
                        selection.queueId === item.id
                          ? 'bg-blue-600/80 border border-blue-500'
                          : 'bg-slate-800/60 hover:bg-slate-700/60'
                      } ${
                        selection.queueType === 'on_demand' && selection.autoMode
                          ? 'opacity-50 pointer-events-none'
                          : ''
                      }`}
                      onClick={() => {
                        if (selection.queueType === 'on_demand' && selection.autoMode) return;
                        selectOnDemandQueue(type || 'WEBAPP', item.id!);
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
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default LineSwitcherDrawer;
