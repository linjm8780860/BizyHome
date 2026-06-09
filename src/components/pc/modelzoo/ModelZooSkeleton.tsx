import React from 'react';
import { cn } from '@/lib/utils';

const LIST_SKELETON_ROWS = Array.from({ length: 5 }, (_, idx) => idx);
const GRID_SKELETON_CARDS = Array.from({ length: 10 }, (_, idx) => idx);
const SIDEBAR_SKELETON_ITEMS = Array.from({ length: 10 }, (_, idx) => idx);

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded bg-slate-800/70 motion-reduce:animate-none', className)}
    />
  );
}

export function ModelZooListSkeleton() {
  return (
    <div className="w-full flex flex-col gap-y-6" role="status" aria-label="模型列表加载中">
      {LIST_SKELETON_ROWS.map(row => (
        <div
          key={row}
          className="w-full rounded-[16px] border border-[rgba(30,41,59,1)] bg-[rgba(2,6,23,1)] px-[12px] py-[16px]"
        >
          <div className="flex items-start">
            <SkeletonBlock className="h-[54px] w-[54px] shrink-0 rounded-[16px] bg-slate-800/80" />
            <div className="ml-[10px] flex min-w-0 flex-1 flex-col">
              <SkeletonBlock className="h-[18px] w-[220px] max-w-[42%]" />
              <div className="mt-[10px] flex items-center gap-2">
                <SkeletonBlock className="h-[18px] w-[74px] rounded-[2px]" />
                <SkeletonBlock className="h-[18px] w-[18px] rounded-[2px]" />
              </div>
              <div className="mt-[10px] space-y-[6px]">
                <SkeletonBlock className="h-[10px] w-[88%]" />
                <SkeletonBlock className="h-[10px] w-[62%]" />
              </div>
              <div className="mt-[12px] flex gap-1">
                <SkeletonBlock className="h-[14px] w-[48px] rounded-full" />
                <SkeletonBlock className="h-[14px] w-[58px] rounded-full" />
                <SkeletonBlock className="h-[14px] w-[42px] rounded-full" />
              </div>
            </div>
          </div>
        </div>
      ))}
      <span className="sr-only">加载中...</span>
    </div>
  );
}

export function ModelZooGridSkeleton() {
  return (
    <div
      className="grid w-full min-w-0 max-w-full grid-cols-1 gap-[19px] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
      role="status"
      aria-label="模型卡片加载中"
    >
      {GRID_SKELETON_CARDS.map(card => (
        <div
          key={card}
          className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,1)] p-1.5 pb-2"
        >
          <SkeletonBlock className="aspect-video w-full rounded-[12px] bg-slate-800/80" />
          <div className="flex h-[132px] flex-col gap-1.5 px-1 pt-2">
            <SkeletonBlock className="h-[18px] w-[72%]" />
            <SkeletonBlock className="h-[18px] w-[72px] rounded-[2px]" />
            <div className="space-y-[6px] pt-[2px]">
              <SkeletonBlock className="h-[10px] w-full" />
              <SkeletonBlock className="h-[10px] w-[70%]" />
            </div>
            <div className="mt-auto flex gap-1">
              <SkeletonBlock className="h-3.5 w-[48px] rounded-full" />
              <SkeletonBlock className="h-3.5 w-[58px] rounded-full" />
            </div>
          </div>
        </div>
      ))}
      <span className="sr-only">加载中...</span>
    </div>
  );
}

export function SidebarFilterSkeleton() {
  return (
    <div
      className="w-[300px] h-full min-w-0 box-border flex flex-col"
      role="status"
      aria-label="筛选加载中"
    >
      <div className="w-full min-w-0 h-full rounded-lg border-[rgba(30,41,59,1)] border-solid border box-border shadow-md bg-[rgba(2,6,23,1)] flex flex-col overflow-hidden">
        {/* 标题行 */}
        <div className="h-[56px] px-[12px] pr-[8px] flex items-center">
          <SkeletonBlock className="h-[14px] w-[56px]" />
          <SkeletonBlock className="ml-auto h-[24px] w-[24px] rounded-[8px]" />
        </div>
        {/* 分类列表 */}
        <div className="px-[8px] pb-[8px] flex flex-col">
          {SIDEBAR_SKELETON_ITEMS.map(idx => (
            <div key={idx} className="h-[32px] flex items-center justify-between px-[4px] mt-[4px]">
              <div className="flex items-center min-w-0 flex-1">
                <SkeletonBlock className="h-[16px] w-[16px] shrink-0 rounded-full" />
                <SkeletonBlock className="ml-[8px] h-[12px] w-[80px] max-w-[50%]" />
              </div>
              <SkeletonBlock className="h-[13px] w-[28px] rounded-full shrink-0" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">加载中...</span>
    </div>
  );
}
