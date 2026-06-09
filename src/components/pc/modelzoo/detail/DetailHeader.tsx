'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronDown, ChevronUp, ChevronRight } from 'lucide-react';
import { ModelDetail } from '@/services/modelzooService';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface DetailHeaderProps {
  detail: ModelDetail;
  onBack: () => void;
  onSwitchModel: (endpoint: string) => void;
}

const COLLAPSED_LINE_COUNT = 2;

export default function DetailHeader({ detail, onBack, onSwitchModel }: DetailHeaderProps) {
  const { display_name, description, related_categories, owner, deprecated, need_auth, new_tag } =
    detail;

  const [isExpanded, setIsExpanded] = useState(false);
  const [showExpandBtn, setShowExpandBtn] = useState(false);
  const descRef = useRef<HTMLParagraphElement>(null);

  const checkOverflow = useCallback(() => {
    if (!descRef.current) return;
    const lineHeight = 22;
    const collapsedHeight = lineHeight * COLLAPSED_LINE_COUNT;
    setShowExpandBtn(descRef.current.scrollHeight > collapsedHeight + 3);
  }, []);

  useEffect(() => {
    checkOverflow();
    if (!descRef.current) return;
    const observer = new ResizeObserver(() => setTimeout(checkOverflow, 100));
    observer.observe(descRef.current);
    return () => observer.disconnect();
  }, [description, checkOverflow]);

  const tags: { text: string; order: number; style: string }[] = [];
  if (owner === 'Self') {
    tags.push({ text: '自部署', order: 1, style: '' });
  } else {
    tags.push({ text: '第三方', order: 1, style: '' });
  }
  if (need_auth === 1) {
    tags.push({ text: '需要实名认证', order: 2, style: '' });
  }
  if (deprecated) {
    tags.push({
      text: '已废弃',
      order: 3,
      style: 'bg-slate-500/20 border-slate-500 text-slate-400',
    });
  }
  tags.sort((a, b) => a.order - b.order);

  const renderModelSwitcher = () => {
    if (!related_categories || related_categories.length <= 1) return null;

    let displayText = '';
    related_categories.forEach(rc => {
      if (rc.endpoint === detail.endpoint) {
        displayText = rc.category;
      }
      if (rc.children) {
        rc.children.forEach((child: any) => {
          if (child.endpoint === detail.endpoint) {
            displayText = `${rc.category} | ${child.sub_category}`;
          }
        });
      }
    });

    if (!displayText && related_categories.length > 0) {
      displayText = related_categories[0].category;
    }

    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className="flex items-center justify-between gap-[4px] h-[36px] px-[12px] rounded-[8px] bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[13px] font-medium whitespace-nowrap outline-none focus:ring-1 focus:ring-slate-500 transition-colors ml-[8px]">
            {displayText}
            <ChevronDown className="w-[14px] h-[14px] ml-[4px] opacity-70" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={8}
          className="w-[260px] p-[6px] bg-[#0F172A] border border-[#1E293B] shadow-2xl rounded-[8px] outline-none"
        >
          <SwitcherMenu
            categories={related_categories}
            currentEndpoint={detail.endpoint}
            onSwitch={onSwitchModel}
          />
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <div className="flex-shrink-0 px-[24px] py-[24px] relative flex items-start">
      <div className="relative z-10 w-full">
        <div className="flex items-center gap-[12px] w-full max-w-3xl">
          <button onClick={onBack} className="flex items-center mt-[1px] ml-[-9px] justify-center">
            <ChevronLeft className="w-[28px] h-[28px] text-slate-100" />
          </button>

          <h1 className="text-[24px] font-semibold text-[#F2F2F2] leading-[140%]">
            {display_name}
          </h1>

          {new_tag && (
            <span className="px-2 h-[18px] rounded-[99px] bg-[rgba(2,246,247,1)] text-[10px] font-normal text-slate-900 flex items-center">
              NEW
            </span>
          )}

          {renderModelSwitcher()}
        </div>

        {description && (
          <div className="mt-[16px] relative">
            <p
              ref={descRef}
              className={`text-[14px] text-slate-100 leading-[22px] ${!isExpanded ? 'line-clamp-2' : ''}`}
            >
              {description}
            </p>
            {showExpandBtn && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="absolute right-0 bottom-0 flex items-center gap-[4px] text-[12px] text-slate-400 hover:text-slate-100 transition-colors bg-slate-950 pl-[8px]"
              >
                {isExpanded ? (
                  <>
                    收起 <ChevronUp className="w-[12px] h-[12px]" />
                  </>
                ) : (
                  <>
                    展开 <ChevronDown className="w-[12px] h-[12px]" />
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {tags.length > 0 && (
          <div className="flex items-center gap-[4px] mt-[8px]">
            {tags.map((tag, idx) => (
              <span
                key={idx}
                className={`inline-flex items-center px-[6px] py-[2px] rounded-[2px] border text-[12px] ${
                  tag.style || 'bg-[#6E29F633] border-primary-50 text-[#C4B5FD]'
                }`}
              >
                {tag.text}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const SUBMENU_CLOSE_DELAY = 300;

function SwitcherMenu({
  categories,
  currentEndpoint,
  onSwitch,
}: {
  categories: any[];
  currentEndpoint: string;
  onSwitch: (endpoint: string) => void;
}) {
  const [hoverCategory, setHoverCategory] = useState<number | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => setHoverCategory(null), SUBMENU_CLOSE_DELAY);
  }, [cancelCloseTimer]);

  const handleEnterCategory = useCallback(
    (id: number) => {
      cancelCloseTimer();
      setHoverCategory(id);
    },
    [cancelCloseTimer]
  );

  const handleEnterSubmenu = useCallback(() => {
    cancelCloseTimer();
  }, [cancelCloseTimer]);

  const handleLeaveMenu = useCallback(() => {
    scheduleClose();
  }, [scheduleClose]);

  useEffect(() => {
    return () => cancelCloseTimer();
  }, [cancelCloseTimer]);

  return (
    <div className="flex flex-col gap-[2px]" onMouseLeave={handleLeaveMenu}>
      {categories.map((rc, idx) => {
        const hasChildren = !!rc.children && rc.children.length > 0;
        const catId = rc.id || idx;
        const isSelected =
          rc.endpoint === currentEndpoint ||
          (hasChildren && rc.children.some((c: any) => c.endpoint === currentEndpoint));

        return (
          <div key={catId} onMouseEnter={() => handleEnterCategory(catId)} className="relative">
            <button
              onClick={() => {
                if (!hasChildren && rc.endpoint) {
                  onSwitch(rc.endpoint);
                }
              }}
              className={`w-full flex items-center justify-between px-[12px] py-[8px] rounded-[6px] text-[13px] font-medium transition-colors outline-none ${
                isSelected
                  ? 'bg-[#1E293B] text-slate-100'
                  : 'text-slate-400 hover:bg-[#1E293B]/60 hover:text-slate-200'
              }`}
            >
              <span className="truncate">{rc.category}</span>
              {hasChildren && (
                <ChevronRight className="w-[14px] h-[14px] opacity-70 flex-shrink-0 ml-[8px]" />
              )}
            </button>

            {hasChildren && hoverCategory === catId && (
              <div
                className="absolute top-0 left-full ml-[6px] w-[220px] p-[6px] bg-[#0F172A] border border-[#1E293B] shadow-2xl rounded-[8px] flex flex-col gap-[2px] z-50"
                onMouseEnter={handleEnterSubmenu}
                onMouseLeave={handleLeaveMenu}
              >
                {rc.children.map((child: any, cIdx: number) => (
                  <button
                    key={child.id || cIdx}
                    onClick={() => {
                      if (child.endpoint) {
                        onSwitch(child.endpoint);
                      }
                    }}
                    className={`w-full text-left px-[12px] py-[8px] rounded-[6px] text-[13px] font-medium transition-colors outline-none ${
                      child.endpoint === currentEndpoint
                        ? 'bg-[#1E293B] text-slate-100'
                        : 'text-slate-400 hover:bg-[#1E293B]/60 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate">{child.sub_category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
