import React, { useState, useEffect, useRef } from 'react';
import { Check, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface ParamOption {
  nodeId: string | number;
  nodeName: string;
  widgetName: string;
  widgetLabel?: string;
  checked: boolean;
}

interface ParamSelectorDialogProps {
  isOpen: boolean;
  loading?: boolean;
  params: ParamOption[];
  onChange: (param: ParamOption, checked: boolean) => void;
  onClose: () => void;
  onFocusNode?: (nodeId: string) => void; // 添加聚焦节点回调
  highlightedNodeId?: string | null; // 添加高亮节点ID
  onToggleCollapse?: () => void; // 添加折叠切换回调
  isCollapsed?: boolean; // 添加折叠状态
}

export default function ParamSelectorDialog({
  isOpen,
  loading,
  params,
  onChange,
  onClose,
  onFocusNode,
  highlightedNodeId,
  onToggleCollapse,
  isCollapsed = false,
}: ParamSelectorDialogProps) {
  // 节点折叠状态
  const [collapsedNodes, setCollapsedNodes] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  // 受控 Popover，仅在 hover 且名称被截断时展示
  const [openNodeId, setOpenNodeId] = useState<string | null>(null);
  const nodeNameRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  // 滚动到高亮节点
  useEffect(() => {
    if (highlightedNodeId && containerRef.current) {
      const nodeElement = containerRef.current.querySelector(
        `[data-node-id="${highlightedNodeId}"]`
      );
      if (nodeElement) {
        nodeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }
  }, [highlightedNodeId]);

  if (!isOpen) return null;

  // 分组
  const grouped = params.reduce(
    (acc, param) => {
      if (!acc[param.nodeId]) {
        acc[param.nodeId] = { nodeName: param.nodeName, params: [] };
      }
      acc[param.nodeId].params.push(param);
      return acc;
    },
    {} as Record<string, { nodeName: string; params: ParamOption[] }>
  );

  // 切换节点折叠状态
  const toggleNodeCollapse = (nodeId: string) => {
    setCollapsedNodes(prev => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  };

  // 聚焦到节点（只聚焦，不高亮）
  const focusOnNode = (nodeId: string) => {
    // 调用父组件传入的回调函数
    if (onFocusNode) {
      onFocusNode(nodeId);
    }
  };

  // 全选/取消全选节点的所有参数
  const toggleSelectAll = (nodeId: string, groupParams: ParamOption[]) => {
    // 检查当前组是否全部选中
    const allChecked = groupParams.every(p => p.checked);

    // 全选或取消全选
    groupParams.forEach(param => {
      onChange(param, !allChecked);
    });
  };

  // 收起时的窄侧边栏内容
  if (isCollapsed) {
    return (
      <div
        className="relative h-full w-12 bg-slate-800 flex flex-col items-center justify-center transition-all duration-300 border-l border-gray-700"
        style={{ maxWidth: 28 }}
      >
        <div className="flex flex-col items-center w-full h-full justify-center">
          <div className="flex-1 flex items-center justify-center w-full">
            <div className="group relative flex items-center justify-center w-full">
              <button
                className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-700 transition-colors"
                onClick={onToggleCollapse || onClose}
                title="展开"
              >
                <svg
                  className="w-6 h-6 text-gray-300 "
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <span className="absolute left-12 top-1/2 -translate-y-1/2 bg-gray-900 text-xs text-white px-2 py-1 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                展开
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative h-full bg-gray-900 shadow-lg border-l border-gray-700 flex flex-col transition-all duration-300 w-80`}
      style={{ maxWidth: 280 }}
      ref={containerRef}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <h3 className={`text-base font-medium text-white transition-all duration-300 opacity-100`}>
          选择需要配置的参数
        </h3>
        <button
          className="text-gray-400 hover:text-gray-200"
          onClick={onToggleCollapse || onClose}
          title={isCollapsed ? '展开' : '折叠'}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-4 scrollbar-custom">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full">
              <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-purple-500 mb-3"></div>
              <div className="text-gray-400 text-xs">参数加载中...</div>
            </div>
          ) : Object.keys(grouped).length === 0 ? (
            <div className="text-gray-400 text-center text-xs py-8">暂无可配置参数</div>
          ) : (
            <div className="space-y-3">
              {Object.entries(grouped).map(([nodeId, group]) => {
                const isCollapsed = collapsedNodes[nodeId];
                const allChecked = group.params.every(p => p.checked);
                const someChecked = group.params.some(p => p.checked);
                const isHighlighted = String(highlightedNodeId) === String(nodeId);

                return (
                  <div
                    key={nodeId}
                    className={`border border-gray-700 rounded-md overflow-visible ${
                      isHighlighted ? 'ring-2 ring-purple-500' : ''
                    }`}
                    data-node-id={nodeId}
                  >
                    <div className="flex items-center justify-between px-3 py-1.5 bg-gray-800">
                      <div className="flex items-center flex-1 min-w-0">
                        <div
                          className="mr-2 cursor-pointer flex-shrink-0"
                          onClick={() => toggleNodeCollapse(String(nodeId))}
                        >
                          {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                        </div>
                        <Popover open={openNodeId === String(nodeId)} onOpenChange={() => {}}>
                          <PopoverTrigger asChild>
                            <div
                              className="font-medium text-gray-200 text-xs cursor-pointer hover:text-gray-100 truncate flex-1 min-w-0"
                              onClick={() => focusOnNode(String(nodeId))}
                              onMouseEnter={() => {
                                const el = nodeNameRefs.current[String(nodeId)];
                                if (el) {
                                  const isTruncated = el.scrollWidth > el.clientWidth + 1;
                                  if (isTruncated) {
                                    setOpenNodeId(String(nodeId));
                                  } else {
                                    setOpenNodeId(null);
                                  }
                                }
                              }}
                              onMouseLeave={() => setOpenNodeId(null)}
                            >
                              <span
                                ref={el => {
                                  nodeNameRefs.current[String(nodeId)] = el;
                                }}
                                className="block truncate"
                              >
                                {group.nodeName}
                              </span>
                            </div>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-auto px-2 py-1 bg-slate-900 text-xs"
                            side="bottom"
                            align="start"
                          >
                            {group.nodeName}
                          </PopoverContent>
                        </Popover>
                        <div className="ml-2 text-xs text-gray-400 flex-shrink-0">
                          ({group.params.length})
                        </div>
                      </div>
                      <button
                        className="flex items-center justify-center h-4 w-4 rounded border border-gray-600 bg-gray-700 flex-shrink-0 ml-2"
                        onClick={e => {
                          e.stopPropagation();
                          toggleSelectAll(String(nodeId), group.params);
                        }}
                      >
                        {allChecked && <Check size={12} className="text-purple-400" />}
                        {!allChecked && someChecked && (
                          <div className="h-1.5 w-1.5 bg-purple-400"></div>
                        )}
                      </button>
                    </div>

                    {!isCollapsed && (
                      <div className="p-1.5 space-y-0.5 bg-gray-850">
                        {group.params.map(param => (
                          <label
                            key={`param-${param.nodeId}-${param.widgetName}`}
                            className="flex items-center px-2 py-1 hover:bg-gray-800 rounded cursor-pointer"
                          >
                            <div className="flex items-center justify-center h-4 w-4 rounded border border-gray-600 mr-2 flex-shrink-0">
                              {param.checked && <Check size={12} className="text-purple-400" />}
                            </div>
                            <input
                              type="checkbox"
                              checked={param.checked}
                              onChange={e => onChange(param, e.target.checked)}
                              className="sr-only"
                            />
                            <span
                              className="text-gray-300 text-xs truncate flex-1 min-w-0"
                              title={param.widgetLabel || param.widgetName}
                            >
                              {param.widgetLabel || param.widgetName}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
