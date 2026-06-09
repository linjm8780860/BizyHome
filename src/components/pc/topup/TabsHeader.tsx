'use client';
import React from 'react';

type Tab = 'membership' | 'coins';

interface TabsHeaderProps {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
}

export default function TabsHeader({ activeTab, onChange }: TabsHeaderProps) {
  return (
    <div className="mb-6">
      <div className="flex border-b border-gray-700/50">
        <button
          onClick={() => onChange('membership')}
          className={`px-0 py-3 mr-8 text-[22px] font-medium relative transition-colors duration-200 ${
            activeTab === 'membership'
              ? 'text-white border-b-2 border-violet-500'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          会员
        </button>
        <button
          onClick={() => onChange('coins')}
          className={`px-0 py-3 mr-8 text-[22px] font-medium relative transition-colors duration-200 ${
            activeTab === 'coins'
              ? 'text-white border-b-2 border-violet-500'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          BZ币
        </button>
      </div>
    </div>
  );
}

//
