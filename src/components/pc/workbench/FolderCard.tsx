import React, { useEffect, useRef, useState } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { MoreVertical } from 'lucide-react';
import Image from 'next/image';
import { ComfyFolder } from '@/types/workbench';
import folderCardBg from '@/assets/images/folder-card-bg.png';

interface FolderCardProps {
  folder: ComfyFolder;
  onClick: () => void;
  onRename?: () => void;
  onDelete?: () => void;
  isDraggingSelf?: boolean;
  isSelected?: boolean;
  disableDnd?: boolean;
}

export default function FolderCard({
  folder,
  onClick,
  onRename,
  onDelete,
  isDraggingSelf = false,
  isSelected = false,
  disableDnd = false,
}: FolderCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef: setDraggableNodeRef,
    isDragging,
  } = useDraggable({
    id: `folder-${folder.id}`,
    data: { type: 'folder', id: folder.id },
    disabled: disableDnd,
  });

  const { isOver, setNodeRef: setDroppableNodeRef } = useDroppable({
    id: `folder-drop-${folder.id}`,
    data: { type: 'folder-drop', id: folder.id },
    disabled: isDraggingSelf || disableDnd,
  });

  const setNodeRef = (node: HTMLElement | null) => {
    setDraggableNodeRef(node);
    setDroppableNodeRef(node);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  const projectCount = (folder.sub_folder_count || 0) + (folder.draft_count || 0);

  return (
    <div
      ref={setNodeRef}
      style={{
        opacity: isDragging ? 0.4 : 1,
        transform: 'translateZ(0)',
        WebkitTransform: 'translateZ(0)',
      }}
      onClick={() => {
        if (!isDragging) onClick();
      }}
      className={`group relative flex flex-col w-full h-[110px] rounded-[16px] cursor-pointer select-none transition-colors duration-150 box-border touch-none min-w-0 border
        ${
          isSelected
            ? 'border-[#E2E8F0] shadow-[0_0_12px_rgba(110,41,246,0.3)]'
            : isOver
              ? 'border-[#E2E8F0]'
              : 'border-[rgba(255,255,255,0.2)] hover:border-[#E2E8F0] bg-[rgba(15,23,42,0.35)]'
        }`}
      {...(!disableDnd ? { ...listeners, ...attributes } : {})}
    >
      <div className="absolute left-[24px] right-[24px] top-[14px] bottom-0 pointer-events-none select-none z-0">
        <Image
          src={folderCardBg}
          alt=""
          fill
          className="object-cover mix-blend-screen"
          priority
          unoptimized
        />
      </div>

      {onRename && onDelete && (
        <div
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20"
          onPointerDown={e => e.stopPropagation()}
          onClick={e => e.stopPropagation()}
        >
          <div className="relative" ref={menuRef}>
            <button
              onClick={e => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-1.5 rounded-md hover:bg-white/10 text-white/60 hover:text-white transition-colors"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-28 bg-[#0F172A] border border-[rgba(100,116,139,0.5)] rounded-[8px] shadow-xl overflow-hidden z-30 py-1 backdrop-blur-md">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onRename();
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-1.5 text-[14px] text-left text-white hover:bg-white/10"
                >
                  重命名
                </button>
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onDelete();
                    setShowMenu(false);
                  }}
                  className="w-full px-3 py-1.5 text-[14px] text-left text-red-400 hover:bg-red-400/10"
                >
                  删除
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className="absolute bottom-0 left-0 right-0 h-[52px] min-h-[40px] z-10 flex flex-col justify-end gap-[6px] pt-[8px] pb-[8px] pl-[14px] pr-[14px] box-border backdrop-blur-[4px] rounded-b-[15px]"
        style={{
          background: 'linear-gradient(359.6deg, #0F172A 0.35%, rgba(15, 23, 42, 0) 94.16%)',
        }}
      >
        <div className="text-[14px] font-semibold text-[rgba(241,245,249,1)] truncate font-['PingFang_SC'] leading-[13px] pr-6">
          {folder.name}
        </div>
        <div className="text-[12px] text-[rgba(203,213,225,0.7)] font-['PingFang_SC'] leading-[16.50px] tracking-[0.28px]">
          {projectCount} 个项目
        </div>
      </div>
    </div>
  );
}
