import React, { useEffect, useRef, useState } from 'react';
import { useDndContext, useDroppable } from '@dnd-kit/core';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import FolderCard from './FolderCard';
import { ComfyFolder } from '@/types/workbench';
import {
  DRAG_HOVER_PAGE_TURN_DELAY,
  FOLDER_JUMP_AMOUNTS,
  getFolderPageSizeByWidth,
} from '@/constants/workbench';

interface FolderSectionProps {
  folders: ComfyFolder[];
  loadedFolders?: ComfyFolder[];
  total: number;
  bufferLength: number;
  viewportOffset: number;
  pageSize: number;
  isLoading: boolean;
  draggingFolderId: number | null;
  onJump: (delta: number) => void;
  onPageSizeChange: (size: number) => void;
  onNavigate: (folder: ComfyFolder) => void;
  onRename: (folder: ComfyFolder) => void;
  onDelete: (folder: ComfyFolder) => void;
  searchKeyword: string;
  onSearchChange: (val: string) => void;
}

// ───────────────────────── Static page-nav button ─────────────────────────
// Pure click button used only when no drag is in progress. Not a droppable.
interface NavButtonProps {
  direction: 'prev' | 'next';
  disabled: boolean;
  onClick: () => void;
}

function NavButton({ direction, disabled, onClick }: NavButtonProps) {
  const positionClass =
    direction === 'prev' ? 'left-[16px] md:left-[9px]' : 'right-[16px] md:right-[30px]';
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`absolute ${positionClass} top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-[0_4px_12px_rgba(0,0,0,0.5)] transition-all
        ${
          disabled
            ? 'bg-[#0F172A]/35 border border-white/5 text-white/20 cursor-not-allowed opacity-30 pointer-events-none'
            : 'cursor-pointer bg-[#0F172A]/85 border border-white/10 text-white/70 hover:text-white hover:bg-[#1E293B] hover:border-white/30 hover:scale-105'
        }`}
    >
      <Icon className="w-5 h-5" />
    </button>
  );
}

// ──────────────────────────── Jump zone (drag-only) ────────────────────────
interface JumpZoneProps {
  id: string;
  side: 'prev' | 'next';
  // Position relative to the grid container, expressed as fractions of grid width.
  offsetFraction: number; // distance from edge (0 = touching edge)
  widthFraction: number; // zone width
  jumpDelta: number; // signed jump amount in cards
  disabled: boolean;
  onJump: (delta: number) => void;
}

function JumpZone({
  id,
  side,
  offsetFraction,
  widthFraction,
  jumpDelta,
  disabled,
  onJump,
}: JumpZoneProps) {
  // Keep droppable always enabled (see PageTurnButton history): toggling
  // disabled mid-drag can leave dnd-kit's isOver stale.
  const { setNodeRef } = useDroppable({
    id,
    data: { type: 'folder-jump', delta: jumpDelta },
  });

  const { collisions } = useDndContext();
  const isOver = collisions?.some(c => c.id === id);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const disabledRef = useRef(disabled);
  const onJumpRef = useRef(onJump);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);
  useEffect(() => {
    onJumpRef.current = onJump;
  }, [onJump]);

  useEffect(() => {
    if (!isOver) return;
    let cancelled = false;
    const tick = () => {
      timerRef.current = setTimeout(() => {
        if (cancelled) return;
        if (!disabledRef.current) onJumpRef.current(jumpDelta);
        tick();
      }, DRAG_HOVER_PAGE_TURN_DELAY);
    };
    tick();
    return () => {
      cancelled = true;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOver, jumpDelta]);

  const positionStyle: React.CSSProperties =
    side === 'prev'
      ? { left: `${offsetFraction * 100}%`, width: `${widthFraction * 100}%` }
      : { right: `${offsetFraction * 100}%`, width: `${widthFraction * 100}%` };

  return (
    <div
      ref={setNodeRef}
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        zIndex: 30,
        background: 'transparent',
        ...positionStyle,
        pointerEvents: disabled ? 'none' : 'auto',
      }}
      aria-hidden="true"
    />
  );
}

// ───────────────────────────── Main section ───────────────────────────────
export default function FolderSection({
  folders,
  loadedFolders,
  total,
  bufferLength,
  viewportOffset,
  pageSize,
  isLoading,
  draggingFolderId,
  onJump,
  onPageSizeChange,
  onNavigate,
  onRename,
  onDelete,
  searchKeyword,
  onSearchChange,
}: FolderSectionProps) {
  const measureRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const lastReportedRef = useRef<number>(pageSize);
  const [hasMeasured, setHasMeasured] = useState(false);

  const isComposingRef = useRef(false);
  const [inputValue, setInputValue] = useState(searchKeyword);

  useEffect(() => {
    setInputValue(searchKeyword);
  }, [searchKeyword]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    if (!isComposingRef.current) {
      onSearchChange(val);
    }
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false;
    onSearchChange((e.target as HTMLInputElement).value);
  };

  const { active } = useDndContext();
  const isDragging = !!active;

  const loadedFoldersList = loadedFolders || folders;

  // Measure available row width and map to a stepped page size.
  useEffect(() => {
    const node = measureRef.current;
    if (!node) return;

    const compute = () => {
      const width = node.clientWidth;
      if (width <= 0) return;
      const next = getFolderPageSizeByWidth(width);
      setHasMeasured(true);
      if (next !== lastReportedRef.current) {
        lastReportedRef.current = next;
        onPageSizeChange(next);
      }
    };

    compute();

    const ro = new ResizeObserver(() => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(compute, 120);
    });
    ro.observe(node);
    return () => {
      ro.disconnect();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [onPageSizeChange]);

  // Native smooth scroll when page or viewportOffset changes
  useEffect(() => {
    const node = measureRef.current;
    if (!node || !hasMeasured) return;
    const itemWidthWithGap = (node.clientWidth + 16) / pageSize;
    const targetScrollLeft = viewportOffset * itemWidthWithGap;
    node.scrollTo({
      left: targetScrollLeft,
      behavior: 'smooth',
    });
  }, [viewportOffset, pageSize, hasMeasured]);

  const capCount = total > 0 ? Math.min(total, bufferLength) : bufferLength;
  const hasPrev = viewportOffset > 0;
  const hasNext = viewportOffset + pageSize < capCount;

  // ─── Jump zones geometry ───
  const zoneFraction = 1 / (6 * Math.max(1, pageSize));
  // Build [innermost, middle, outermost] in offset order from edge:
  const zonesPrev = FOLDER_JUMP_AMOUNTS.map((amount, idx) => {
    // amount index 0 = innermost (1), 2 = outermost (3)
    const offsetFraction = (FOLDER_JUMP_AMOUNTS.length - 1 - idx) * zoneFraction;
    return {
      id: `folder-jump-prev-${idx}`,
      key: `prev-${idx}`,
      offsetFraction,
      widthFraction: zoneFraction,
      jumpDelta: -amount,
    };
  });
  const zonesNext = FOLDER_JUMP_AMOUNTS.map((amount, idx) => {
    const offsetFraction = (FOLDER_JUMP_AMOUNTS.length - 1 - idx) * zoneFraction;
    return {
      id: `folder-jump-next-${idx}`,
      key: `next-${idx}`,
      offsetFraction,
      widthFraction: zoneFraction,
      jumpDelta: amount,
    };
  });

  const showSkeletons = !hasMeasured || (isLoading && loadedFoldersList.length === 0);

  return (
    <div className="w-full mb-2">
      {' '}
      <div className="flex items-center gap-4 mb-3 pl-[8px] pr-6 md:pr-12">
        <h2 className="text-[14px] font-semibold text-slate-400 font-['PingFang_SC'] shrink-0">
          目录 ({total})
        </h2>

        <div className="relative w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[14px] h-[14px] text-[rgba(100,116,139,1)]" />
          <Input
            placeholder="搜索目录"
            value={inputValue}
            onChange={handleInputChange}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            className="w-full bg-transparent border-[rgba(51,65,85,1)] border-solid border text-[rgba(241,245,249,1)] rounded-[8px] pl-9 h-[32px] font-['Inter'] text-[13px] focus:border-[rgba(100,116,139,1)] focus:ring-0"
          />
        </div>
      </div>
      <div className="relative pl-[8px] pr-6 md:pr-12">
        {/* Edge gradients - purely visual */}
        <div
          className={`absolute left-0 top-0 bottom-0 w-16 md:w-24 z-10 pointer-events-none transition-opacity duration-300 ${hasPrev ? 'opacity-100' : 'opacity-0'}`}
          style={{
            background: 'linear-gradient(271.64deg, rgba(2, 6, 23, 0) 1.25%, #020617 69.62%)',
          }}
        />
        <div
          className={`absolute right-0 top-0 bottom-0 w-16 md:w-24 z-10 pointer-events-none transition-opacity duration-300 ${hasNext ? 'opacity-100' : 'opacity-0'}`}
          style={{
            background: 'linear-gradient(91.64deg, rgba(2, 6, 23, 0) 1.25%, #020617 69.62%)',
          }}
        />
        <NavButton direction="prev" disabled={!hasPrev} onClick={() => onJump(-pageSize)} />
        <NavButton direction="next" disabled={!hasNext} onClick={() => onJump(pageSize)} />

        <div className="w-full overflow-x-auto scrollbar-hidden" ref={measureRef}>
          {showSkeletons ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.max(1, pageSize)}, minmax(0, 1fr))`,
                gap: '16px',
              }}
              className="py-1.5 w-full"
            >
              {[...Array(Math.max(1, pageSize))].map((_, i) => (
                <div
                  key={`skeleton-${i}`}
                  className="w-full h-[110px] rounded-[16px] bg-slate-800/30 animate-pulse"
                />
              ))}
            </div>
          ) : loadedFoldersList.length === 0 ? (
            <div className="w-full h-[122px] pl-[40px] flex items-center justify-center text-slate-500 text-[14px]">
              未搜到相关目录
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${loadedFoldersList.length}, minmax(0, 1fr))`,
                gap: '16px',
                width: `calc(${loadedFoldersList.length} * (100% + 16px) / ${pageSize} - 16px)`,
              }}
              className="py-1.5"
            >
              {loadedFoldersList.map(folder => (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  isDraggingSelf={draggingFolderId === folder.id}
                  onClick={() => onNavigate(folder)}
                  onRename={() => onRename(folder)}
                  onDelete={() => onDelete(folder)}
                />
              ))}
            </div>
          )}
        </div>

        {isDragging && (
          <>
            {zonesPrev.map(z => (
              <JumpZone
                key={z.key}
                id={z.id}
                side="prev"
                offsetFraction={z.offsetFraction}
                widthFraction={z.widthFraction}
                jumpDelta={z.jumpDelta}
                disabled={!hasPrev}
                onJump={onJump}
              />
            ))}
            {zonesNext.map(z => (
              <JumpZone
                key={z.key}
                id={z.id}
                side="next"
                offsetFraction={z.offsetFraction}
                widthFraction={z.widthFraction}
                jumpDelta={z.jumpDelta}
                disabled={!hasNext}
                onJump={onJump}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
