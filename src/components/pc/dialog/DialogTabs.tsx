'use client';

import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import type { TabConfig } from './configs/BaseConfig';
import { cn } from '@/lib/utils';

interface DialogTabsProps {
  tabs: TabConfig[];
  currentTab: string;
  onTabChange: (tab: string) => void;
  children?: React.ReactNode;
  className?: string;
}

export default function DialogTabs({
  tabs,
  currentTab,
  onTabChange,
  children,
  className = '',
}: DialogTabsProps) {
  return (
    <Tabs
      value={currentTab}
      onValueChange={onTabChange}
      className={cn('h-full flex flex-col', className)}
    >
      <TabsList className="flex mb-[20px] bg-[#1E293B] text-white text-sm shrink-0 border-0 rounded-full p-1 w-fit gap-[10px]">
        {tabs.map(tab => (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            className="text-base font-medium w-[88px] px-3 py-1 box-content rounded-full data-[state=active]:bg-[#475569] data-[state=active]:text-[#F1F5F9] data-[state=inactive]:bg-[#1E293B] data-[state=inactive]:text-[#94A3B8] border-0 shadow-none focus:outline-none focus-visible:outline-none transition-all duration-200"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(tab => (
        <TabsContent key={tab.id} value={tab.id} className="flex-1 flex flex-col mt-0 outline-none">
          {children}
        </TabsContent>
      ))}
    </Tabs>
  );
}
