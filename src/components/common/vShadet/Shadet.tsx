'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ShadetProps {
  content?: string;
  z?: string;
  className?: string;
}

const Shadet: React.FC<ShadetProps> = ({ content, z, className }) => {
  return (
    <div className={cn('w-[100vw] h-[100vh] fixed inset-0 z-50 bg-black/80', z)}>
      <div
        className={cn(
          'flex p-10 overflow-hidden max-w-[500px] bg-[#222] fixed left-1/2 top-1/2 w-full -translate-x-1/2 -translate-y-1/2 gap-2 border shadow-lg sm:rounded-lg',
          className
        )}
      >
        <p>{content}</p>
        <div className="flex justify-center space-x-1">
          <span className="w-1 h-1 mt-3.5 bg-slate-300 rounded-full animate-pulse"></span>
          <span className="w-1 h-1 mt-3.5 bg-slate-300 rounded-full animate-[pulse_1.2s_ease-in-out_0.2s_infinite]"></span>
          <span className="w-1 h-1 mt-3.5 bg-slate-300 rounded-full animate-[pulse_1.2s_ease-in-out_0.4s_infinite]"></span>
          <span className="w-1 h-1 mt-3.5 bg-slate-300 rounded-full animate-[pulse_1.2s_ease-in-out_0.6s_infinite]"></span>
          <span className="w-1 h-1 mt-3.5 bg-slate-300 rounded-full animate-[pulse_1.2s_ease-in-out_0.8s_infinite]"></span>
        </div>
      </div>
    </div>
  );
};

export default Shadet;

// 添加CSS动画
export const ShadetStyles = `
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0;
    }
  }
`;
