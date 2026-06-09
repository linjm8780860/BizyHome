import React from 'react';
import { cn } from '@/lib/utils';

interface AuthNoticeBoxProps {
  title: string;
  items: string[];
  className?: string;
}

export default function AuthNoticeBox({ title, items, className }: AuthNoticeBoxProps) {
  return (
    <>
      <h4 className="text-base font-extrabold text-slate-100 ">{title}</h4>
      <div
        className={cn(
          'w-full bg-[#0F172A] rounded-lg overflow-hidden border border-slate-800/50',
          className
        )}
      >
        <div className="px-6 py-4 space-y-3">
          <div className="space-y-1.5 text-[13px] text-slate-400 leading-6 font-medium">
            {items.map((item, index) => (
              <p key={index}>{item}</p>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
