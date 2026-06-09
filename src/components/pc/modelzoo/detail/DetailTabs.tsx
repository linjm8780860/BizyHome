'use client';

import React from 'react';

type DetailTab = 'playground' | 'docs' | 'price';

const TAB_LIST: { key: DetailTab; label: string }[] = [
  { key: 'playground', label: '在线体验' },
  { key: 'docs', label: '接入文档' },
  { key: 'price', label: '价格' },
];

interface DetailTabsProps {
  activeTab: DetailTab;
  onTabChange: (tab: DetailTab) => void;
  /** 标准模型 API 的 endpoint（与详情接口字段一致），用于跳转调用记录时筛选项 */
  recordsEndpoint?: string;
}

export default function DetailTabs({
  activeTab,
  onTabChange,
  recordsEndpoint,
  className,
}: DetailTabsProps & { className?: string }) {
  const recordsHref =
    recordsEndpoint && recordsEndpoint.trim().length > 0
      ? `/pc/records?endpoint=${encodeURIComponent(recordsEndpoint.trim())}`
      : '/pc/records';
  return (
    <div className={`flex-shrink-0 flex items-center justify-between ${className || ''}`}>
      <div className="flex items-center">
        {TAB_LIST.map(tab => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`relative px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.key ? 'text-white' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {tab.label}
            {activeTab === tab.key && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-500" />
            )}
          </button>
        ))}
      </div>

      <a
        href={recordsHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center h-[36px] px-[12px] rounded-[8px] border border-slate-700 text-slate-100 text-[14px] hover:bg-slate-800 transition-colors"
      >
        查看调用记录
      </a>
    </div>
  );
}
