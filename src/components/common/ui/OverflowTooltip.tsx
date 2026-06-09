'use client';

import React, { useRef, useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import VTooltip from '@/components/pc/models/vTooltip';

interface OverflowTooltipProps {
  content: string;
  className?: string;
}

export const OverflowTooltip = ({ content, className }: OverflowTooltipProps) => {
  const textRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      const el = textRef.current;
      if (el) {
        setIsOverflowing(el.scrollWidth > el.clientWidth);
      }
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [content]);

  return (
    <VTooltip content={content} disabled={!isOverflowing}>
      <div className="w-full">
        <div ref={textRef} className={cn('truncate', className)}>
          {content}
        </div>
      </div>
    </VTooltip>
  );
};
