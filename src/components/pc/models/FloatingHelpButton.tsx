'use client';
import { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import Image from 'next/image';
import questionIconHover from '@/assets/images/question.svg';
import questionIcon from '@/assets/images/question-sleep.svg';
const HELP_URL = 'https://siliconflow.feishu.cn/share/base/form/shrcnhYZZpLLsLZpLiTqdvzqcCh';

export default function FloatingHelpButton() {
  const [isVisible, setIsVisible] = useState(true);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isMounted, setIsMounted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const windowSizeRef = useRef({ width: 0, height: 0 });
  const buttonRef = useRef<HTMLDivElement>(null);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false); // 这里通过 mousemove 事件来判断是 click 还是 drag

  useEffect(() => {
    setIsMounted(true);

    if (typeof window === 'undefined') return;

    // 初始化窗口大小和位置
    const currentWidth = window.innerWidth;
    const currentHeight = window.innerHeight;
    windowSizeRef.current = { width: currentWidth, height: currentHeight };
    setPosition({ x: currentWidth - 63, y: currentHeight - 80 });

    const handleResize = () => {
      const newWidth = window.innerWidth;
      const newHeight = window.innerHeight;
      const prevSize = windowSizeRef.current;

      setPosition(prev => {
        const relativeX = prev.x / prevSize.width;
        const relativeY = prev.y / prevSize.height;
        const newX = newWidth * relativeX;
        const newY = newHeight * relativeY;
        const maxX = newWidth - 60;
        const maxY = newHeight - 60;

        return {
          x: Math.max(0, Math.min(maxX, newX)),
          y: Math.max(0, Math.min(maxY, newY)),
        };
      });

      windowSizeRef.current = { width: newWidth, height: newHeight };
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsVisible(false);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[title="关闭"]')) {
      return;
    }
    setIsDragging(true);
    hasMoved.current = false;
    dragStartPos.current = { x: e.clientX, y: e.clientY };

    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }

    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && typeof window !== 'undefined') {
        const moveX = Math.abs(e.clientX - dragStartPos.current.x);
        const moveY = Math.abs(e.clientY - dragStartPos.current.y);
        const hasMovedEnough = moveX > 5 || moveY > 5;

        if (hasMovedEnough) {
          hasMoved.current = true;

          const newX = e.clientX - dragOffset.x;
          const newY = e.clientY - dragOffset.y;

          const maxX = window.innerWidth - 60;
          const maxY = window.innerHeight - 60;
          const minX = 0;
          const minY = 0;

          setPosition({
            x: Math.max(minX, Math.min(maxX, newX)),
            y: Math.max(minY, Math.min(maxY, newY)),
          });
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setTimeout(() => {
        hasMoved.current = false;
      }, 10);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  const handleHelpClick = (e: React.MouseEvent) => {
    if (hasMoved.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    window.open(HELP_URL, '_blank');
  };

  if (!isVisible || !isMounted) {
    return null;
  }

  return (
    <div
      ref={buttonRef}
      className="fixed z-50 cursor-move"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: isDragging ? 'scale(1.05)' : 'scale(1)',
        transition: isDragging ? 'none' : 'transform 0.2s',
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="relative bg-[#0F172A99] rounded-[8px] shadow-lg  border-[#0F172A99] transition-all duration-200 group">
        <div className="absolute bottom-full right-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
          <div className="bg-slate-800 text-white p-[6px] text-[12px]rounded shadow-lg rounded-[8px]">
            意见反馈
          </div>
        </div>
        <button
          onClick={handleHelpClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="w-12 h-12 flex items-center rounded-[8px]  justify-center group-hover:bg-slate-900 text-slate-400 hover:text-slate-100 transition-colors"
        >
          <Image
            src={isHovered ? questionIconHover : questionIcon}
            alt="help"
            className="w-6 h-6"
          />
        </button>
        <button
          onClick={handleClose}
          className="absolute -top-3 -right-2 w-5 h-5 bg-[#0F172A99] group-hover:bg-slate-900 rounded-full flex items-center justify-center text-slate-400 text-xs transition-colors cursor-pointer z-10"
          title="关闭"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
