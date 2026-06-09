'use client';

import React from 'react';
import { cn } from '@/lib/utils';

/** 画小方块表示比例长宽，可复用于 trigger 等 */
export function RatioVisualizer({
  ratio,
  active,
  className,
}: {
  ratio: string;
  active?: boolean;
  className?: string;
}) {
  const [w, h] = (ratio || '').split(':').map(Number);
  if (!w || !h) return <div className="w-3.5 h-3.5 bg-slate-400/20 rounded-sm shrink-0" />;

  const maxW = 14;
  const maxH = 14;
  const minSide = 6;
  const aspect = w / h;
  let drawW: number;
  let drawH: number;
  if (aspect >= 1) {
    drawW = maxW;
    drawH = Math.max(maxW / aspect, minSide);
  } else {
    drawH = maxH;
    drawW = Math.max(maxH * aspect, minSide);
  }

  return (
    <div
      style={{ width: `${drawW}px`, height: `${drawH}px` }}
      className={cn(
        'border rounded-[2px] shrink-0 transition-colors',
        active
          ? 'border-slate-600 dark:border-slate-400'
          : 'border-slate-400 dark:border-slate-500',
        className
      )}
    />
  );
}

export const SparkleIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
  </svg>
);
