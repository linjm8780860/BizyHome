import React from 'react';
import emptyStateIcon from '@/assets/images/empty-state.png';

interface EmptyStateProps {
  message?: string;
}

export default function EmptyState({ message = '此目录下暂无内容' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center w-full h-[400px] text-slate-400">
      <div className="w-[120px] h-[80px] mb-4 flex items-center justify-center">
        <img
          src={emptyStateIcon.src}
          alt="Empty State"
          className="w-full h-full object-contain opacity-70"
        />
      </div>
      <p className="text-[14px] font-['PingFang_SC']">{message}</p>
    </div>
  );
}
