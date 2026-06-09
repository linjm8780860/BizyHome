import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { BreadcrumbItem } from '@/types/workbench';
import { ChevronRight, Home, Folder } from 'lucide-react';

interface BreadcrumbNavProps {
  breadcrumbs: BreadcrumbItem[];
  onNavigate: (index: number) => void;
  currentFolderId?: number;
  draggingFolderId?: number | null;
}

type Crumb =
  | { kind: 'item'; id: number; name: string; index: number }
  | { kind: 'ellipsis'; targetIndex: number };

// SSR safe browser detection
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface DroppableCrumbItemProps {
  crumb: { id: number; name: string; index: number };
  isLast: boolean;
  onNavigate: (index: number) => void;
  currentFolderId?: number;
  draggingFolderId?: number | null;
}

function DroppableCrumbItem({
  crumb,
  isLast,
  onNavigate,
  currentFolderId,
  draggingFolderId,
}: DroppableCrumbItemProps) {
  const isRoot = crumb.index === 0;

  // 不可以拖拽到自己当前所在的目录，以及拖拽文件夹不可拖拽到自己
  const isDisabled = isLast || crumb.id === currentFolderId || crumb.id === draggingFolderId;

  const { isOver, setNodeRef } = useDroppable({
    id: `folder-drop-${crumb.id}`,
    data: { type: 'folder-drop', id: crumb.id },
    disabled: isDisabled,
  });

  return (
    <button
      ref={setNodeRef}
      onClick={() => {
        if (!isLast) onNavigate(crumb.index);
      }}
      className={`flex items-center h-[36px] rounded-[8px] leading-[24px] transition-all gap-2 border select-none ${
        isOver
          ? 'bg-[rgba(255,255,255,0.08)] border-[rgba(255,255,255,0.6)] text-white shadow-[0_0_12px_rgba(255,255,255,0.15)]'
          : 'border-transparent'
      } ${
        isLast
          ? 'text-[rgba(241,245,249,1)] cursor-default'
          : 'text-[rgba(241,245,249,1)] hover:bg-[rgba(255,255,255,0.05)] cursor-pointer'
      }`}
      disabled={isLast}
    >
      {isRoot ? (
        <Home className="w-[16px] h-[16px] text-[rgba(241,245,249,1)]" />
      ) : (
        <Folder className="w-[16px] h-[16px] text-[rgba(241,245,249,1)]" />
      )}
      <span className="max-w-[180px] truncate">{crumb.name}</span>
    </button>
  );
}

export default function BreadcrumbNav({
  breadcrumbs,
  onNavigate,
  currentFolderId,
  draggingFolderId,
}: BreadcrumbNavProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  // Detect overflow: if full breadcrumb exceeds container width, collapse.
  useIsoLayoutEffect(() => {
    if (!containerRef.current || !measureRef.current) return;
    const check = () => {
      if (!containerRef.current || !measureRef.current) return;
      if (breadcrumbs.length <= 2) {
        setCollapsed(false);
        return;
      }
      const containerW = containerRef.current.clientWidth;
      const fullW = measureRef.current.scrollWidth;
      setCollapsed(fullW > containerW);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [breadcrumbs]);

  // Build visible crumbs.
  // Per spec: when collapsed, keep root("全部文件") and last item; the middle is "...".
  // Clicking "..." returns to the second-to-last (i.e. last - 1).
  const buildCrumbs = (force: boolean): Crumb[] => {
    if (!force || breadcrumbs.length <= 2) {
      return breadcrumbs.map((c, i) => ({
        kind: 'item' as const,
        id: c.id,
        name: c.name,
        index: i,
      }));
    }
    return [
      { kind: 'item', id: breadcrumbs[0].id, name: breadcrumbs[0].name, index: 0 },
      { kind: 'ellipsis', targetIndex: breadcrumbs.length - 2 },
      {
        kind: 'item',
        id: breadcrumbs[breadcrumbs.length - 1].id,
        name: breadcrumbs[breadcrumbs.length - 1].name,
        index: breadcrumbs.length - 1,
      },
    ];
  };

  const visibleCrumbs = buildCrumbs(collapsed);
  const fullCrumbs = buildCrumbs(false);

  const renderCrumb = (crumb: Crumb, i: number, list: Crumb[], isMeasurer = false) => {
    const isLast = i === list.length - 1;

    if (crumb.kind === 'ellipsis') {
      return (
        <React.Fragment key={`ellipsis-${i}`}>
          <button
            onClick={() => onNavigate(crumb.targetIndex)}
            className="flex items-center h-[36px] px-2 rounded-[8px] leading-[24px] text-[rgba(148,163,184,1)] hover:text-white hover:bg-[rgba(255,255,255,0.05)] cursor-pointer transition-colors"
            title="返回上一级"
          >
            <span>...</span>
          </button>
          {!isLast && (
            <ChevronRight className="w-[16px] h-[16px] text-[rgba(255,255,255,0.4)] mx-1 flex-shrink-0" />
          )}
        </React.Fragment>
      );
    }

    return (
      <React.Fragment key={`${crumb.id}-${i}`}>
        {isMeasurer ? (
          <button
            onClick={() => {
              if (!isLast) onNavigate(crumb.index);
            }}
            className={`flex items-center h-[36px] px-2.5 rounded-[8px] leading-[24px] transition-all gap-2 border border-transparent select-none ${
              isLast
                ? 'text-[rgba(241,245,249,1)] cursor-default'
                : 'text-[rgba(241,245,249,1)] hover:bg-[rgba(255,255,255,0.05)] cursor-pointer'
            }`}
            disabled={isLast}
          >
            {crumb.index === 0 ? (
              <Home className="w-[16px] h-[16px] text-[rgba(241,245,249,1)]" />
            ) : (
              <Folder className="w-[16px] h-[16px] text-[rgba(241,245,249,1)]" />
            )}
            <span className="max-w-[180px] truncate">{crumb.name}</span>
          </button>
        ) : (
          <DroppableCrumbItem
            crumb={crumb}
            isLast={isLast}
            onNavigate={onNavigate}
            currentFolderId={currentFolderId}
            draggingFolderId={draggingFolderId}
          />
        )}

        {!isLast && (
          <ChevronRight className="w-[16px] h-[16px] text-[rgba(255,255,255,0.4)] mx-1 flex-shrink-0" />
        )}
      </React.Fragment>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-w-0 overflow-hidden font-['Inter'] text-[14px]"
    >
      {/* Visible (possibly collapsed) row */}
      <div className="flex items-center">
        {visibleCrumbs.map((c, i, list) => renderCrumb(c, i, list, false))}
      </div>
      {/* Hidden measurer with full breadcrumbs */}
      <div
        ref={measureRef}
        className="absolute -top-[9999px] left-0 flex items-center pointer-events-none invisible whitespace-nowrap"
        aria-hidden="true"
      >
        {fullCrumbs.map((c, i, list) => renderCrumb(c, i, list, true))}
      </div>
    </div>
  );
}
