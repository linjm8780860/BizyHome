'use client';

import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface DetailSkeletonProps {
  onClose: () => void;
}
//骨架屏
export default function DetailSkeleton({ onClose }: DetailSkeletonProps) {
  return (
    <div className="flex w-full h-full bg-[#020617] overflow-hidden relative">
      {/* Left Side: Preview Area Placeholder */}
      <div className="flex-1 relative flex flex-col items-center justify-center bg-[#020617] overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 left-6 z-50 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Center Spinner */}
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>

      {/* Right Side: Info Panel Placeholder */}
      <div className="w-[400px] h-full flex flex-col bg-[#020617] border-l border-[#5270A1]/30 relative flex-shrink-0">
        <div className="flex-1 px-6 pt-8 space-y-8">
          {/* Author Info Placeholder */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/5 animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-24 bg-white/5 rounded animate-pulse" />
              <div className="h-3 w-16 bg-white/5 rounded animate-pulse" />
            </div>
          </div>

          {/* Meta Placeholder */}
          <div className="space-y-2">
            <div className="h-3 w-32 bg-white/5 rounded animate-pulse" />
            <div className="h-3 w-24 bg-white/5 rounded animate-pulse" />
          </div>

          {/* Title & Description Placeholder */}
          <div className="space-y-3">
            <div className="h-6 w-3/4 bg-white/5 rounded animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-full bg-white/5 rounded animate-pulse" />
              <div className="h-4 w-full bg-white/5 rounded animate-pulse" />
              <div className="h-4 w-2/3 bg-white/5 rounded animate-pulse" />
            </div>
          </div>

          {/* Resources Placeholder */}
          <div className="space-y-4">
            <div className="h-4 w-20 bg-white/5 rounded animate-pulse" />
            <div className="h-20 w-full bg-white/5 rounded-xl animate-pulse" />
            <div className="h-20 w-full bg-white/5 rounded-xl animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
