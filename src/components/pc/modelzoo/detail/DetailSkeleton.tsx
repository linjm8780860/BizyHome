'use client';

import React from 'react';
import { cn } from '@/lib/utils';

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded bg-white/5 motion-reduce:animate-none', className)} />
  );
}

export default function DetailSkeleton() {
  return (
    <div className="pr-[48px] pl-[48px] pt-[24px]">
      {/* 背景区域（与真实页面结构一致） */}
      <div className="relative overflow-x-hidden -mx-[48px] px-[48px]">
        <div className="relative z-10">
          {/* DetailHeader */}
          <div className="flex-shrink-0 px-[24px] py-[24px] relative flex items-start">
            <div className="relative z-10 w-full" role="status" aria-label="模型详情加载中">
              <div className="flex items-center gap-[12px] w-full max-w-3xl">
                {/* 返回按钮 */}
                <SkeletonBlock className="w-[28px] h-[28px] rounded-full shrink-0" />
                {/* 标题 */}
                <SkeletonBlock className="h-[28px] w-[180px]" />
                {/* 分类选择器 */}
                <SkeletonBlock className="h-[36px] w-[140px] rounded-[8px]" />
              </div>
              {/* 描述 */}
              <div className="mt-[16px] space-y-[6px]">
                <SkeletonBlock className="h-[14px] w-full" />
                <SkeletonBlock className="h-[14px] w-3/4" />
              </div>
              {/* 标签 */}
              <div className="flex items-center gap-[4px] mt-[8px]">
                <SkeletonBlock className="h-[22px] w-[48px] rounded-[2px]" />
                <SkeletonBlock className="h-[22px] w-[72px] rounded-[2px]" />
              </div>
            </div>
          </div>

          {/* DetailTabs */}
          <div className="sticky top-0 z-20 rounded-b-[28px] bg-transparent">
            <div className="flex items-center justify-between px-[24px]">
              <div className="flex items-center">
                <SkeletonBlock className="h-[40px] w-[60px]" />
                <SkeletonBlock className="h-[40px] w-[60px]" />
                <SkeletonBlock className="h-[40px] w-[60px]" />
              </div>
              <SkeletonBlock className="h-[36px] w-[100px] rounded-[8px]" />
            </div>
          </div>
        </div>
      </div>

      {/* Playground 区域 */}
      <div className="w-full mt-[16px]">
        <div className="flex gap-[24px] py-[16px]">
          {/* 左侧: 表单 */}
          <div className="relative flex min-h-[calc(100vh-120px)] w-1/4 min-w-[440px] flex-shrink-0 flex-col self-start rounded-[8px] border border-slate-900 bg-slate-950">
            <div className="flex-1 overflow-y-auto px-[24px] pt-[16px] pb-[16px] flex flex-col gap-[20px]">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="bg-slate-900 rounded-[8px] p-[8px] space-y-[8px]">
                  <SkeletonBlock className="h-[18px] w-[80px]" />
                  <SkeletonBlock className="h-[30px] w-full rounded-[6px]" />
                </div>
              ))}
            </div>
            <div className="sticky bottom-0 z-10 mt-auto rounded-b-[8px] border-t border-slate-800 bg-slate-950 px-[24px] pb-[28px] pt-[16px]">
              <div className="flex gap-[12px]">
                <SkeletonBlock className="h-[40px] flex-1 rounded-full" />
                <SkeletonBlock className="h-[40px] flex-1 rounded-full bg-[#6E29F6]/30" />
              </div>
            </div>
          </div>

          {/* 右侧: 输出预览 */}
          <div className="flex-1 sticky top-[80px] h-[calc(100vh-120px)]">
            <div className="h-full flex flex-col min-h-0">
              <div className="flex items-center gap-[4px] mb-[8px]">
                <SkeletonBlock className="h-[24px] w-[68px] rounded-[6px]" />
                <SkeletonBlock className="h-[24px] w-[60px] rounded-[6px]" />
              </div>
              <div className="flex-1 min-h-0 rounded-[16px] border border-slate-900 bg-slate-950 p-[16px] space-y-[12px]">
                <SkeletonBlock className="h-[200px] w-full rounded-[12px]" />
                <SkeletonBlock className="h-[16px] w-1/2" />
                <SkeletonBlock className="h-[16px] w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
