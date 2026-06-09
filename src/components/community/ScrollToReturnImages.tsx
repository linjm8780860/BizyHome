'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScrollToReturnImagesProps {
  containerRef?: React.RefObject<HTMLDivElement | null>;
  targetSelector?: string;
  className?: string;
}

export default function ScrollToReturnImages({
  containerRef,
  targetSelector = '#return-images-section',
  className,
}: ScrollToReturnImagesProps) {
  const [visible, setVisible] = useState(true);

  const handleScroll = () => {
    const target = document.querySelector(targetSelector);
    if (!target) return;

    if (containerRef?.current) {
      containerRef.current.scrollTo({
        top: (target as HTMLElement).offsetTop - 20,
        behavior: 'smooth',
      });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Optional: Hide button when already at or past the section
  useEffect(() => {
    // const scrollContainer = containerRef?.current || window;
    const checkScroll = () => {
      const target = document.querySelector(targetSelector);
      if (!target) {
        setVisible(false);
        return;
      }

      const rect = target.getBoundingClientRect();

      if (containerRef?.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        // If the top of the section is within the visible part of the container
        if (rect.top < containerRect.bottom - 100) {
          setVisible(false);
        } else {
          setVisible(true);
        }
      } else {
        // If the top of the section is visible in the viewport
        if (rect.top < window.innerHeight - 100) {
          setVisible(false);
        } else {
          setVisible(true);
        }
      }
    };

    if (containerRef?.current) {
      containerRef.current.addEventListener('scroll', checkScroll);
    } else {
      window.addEventListener('scroll', checkScroll);
    }

    // Initial check
    setTimeout(checkScroll, 500);

    return () => {
      if (containerRef?.current) {
        containerRef.current.removeEventListener('scroll', checkScroll);
      } else {
        window.removeEventListener('scroll', checkScroll);
      }
    };
  }, [containerRef, targetSelector]);

  if (!visible) return null;

  return (
    <button
      onClick={handleScroll}
      className={cn(
        'absolute bottom-8 right-16 z-50',
        'flex items-center gap-2 px-6 py-3 rounded-full',
        'bg-[#1e293b] hover:bg-[#334155] border border-slate-700',
        'text-white text-sm font-medium shadow-2xl transition-all hover:scale-105 active:scale-95',
        'animate-in fade-in slide-in-from-bottom-4 duration-500',
        className
      )}
    >
      <span>查看返图</span>
      <ChevronDown className="w-4 h-4" />
    </button>
  );
}
