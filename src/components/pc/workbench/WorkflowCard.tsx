import React, { useEffect, useRef, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Workflow } from '@/types/workbench';
import { Checkbox } from '@/components/ui/checkbox';
import Image from 'next/image';

import { Pencil, Download, Trash2, Copy } from 'lucide-react';
import sidebar5Icon from '@/assets/images/sidebar-5.svg';
import VTooltip from '@/components/pc/models/vTooltip';

interface WorkflowCardProps {
  workflow: Workflow;
  onClick: () => void;
  isBatchMode: boolean;
  isSelected: boolean;
  onSelectChange: (checked: boolean) => void;
  onRename: (newName: string) => Promise<void> | void;
  onCopy: () => void;
  onDownload: () => void;
  onDelete: () => void;
  onMove: () => void;
}

export default function WorkflowCard({
  workflow,
  onClick,
  isBatchMode,
  isSelected,
  onSelectChange,
  onRename,
  onCopy,
  onDownload,
  onDelete,
  // onMove,
}: WorkflowCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(workflow.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) setEditName(workflow.name);
  }, [workflow.name, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = async () => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== workflow.name) {
      try {
        await onRename(trimmed);
      } catch {
        setEditName(workflow.name);
      }
    } else {
      setEditName(workflow.name);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSave();
    else if (e.key === 'Escape') {
      setEditName(workflow.name);
      setIsEditing(false);
    }
  };

  // Drag is disabled in batch mode and while editing name.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `draft-${workflow.id}`,
    data: { type: 'draft', id: workflow.id },
    disabled: isBatchMode || isEditing,
  });

  // Stop pointerdown from reaching drag listeners (so action buttons stay clickable).
  const stopDragPointer = (e: React.PointerEvent) => e.stopPropagation();

  return (
    <div
      ref={setNodeRef}
      style={{
        opacity: isDragging ? 0.4 : 1,
        boxShadow: isHovered || isSelected ? '0px 4px 24px -1px rgba(0, 0, 0, 0.2)' : 'none',
        background:
          isHovered || isSelected
            ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.01) 100%)'
            : 'rgba(11, 15, 23, 0.7)',
        zIndex: isHovered || isSelected ? 10 : 'auto',
        transform: 'translateZ(0)',
        willChange: 'transform, opacity',
      }}
      className={`relative w-full h-[108px] rounded-[16px] cursor-pointer transition-colors duration-300 group backdrop-blur-[20px] select-none touch-none border ${
        isSelected || isHovered
          ? 'border-[rgba(255,255,255,0.3)]'
          : 'border-[rgba(255,255,255,0.2)]'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      onClick={() => {
        if (isDragging) return;
        if (isBatchMode) onSelectChange(!isSelected);
        else onClick();
      }}
      {...listeners}
      {...attributes}
    >
      {/* Batch mode checkbox */}
      {isBatchMode && (
        <div
          className="absolute top-3 right-3 z-20"
          onPointerDown={stopDragPointer}
          onClick={e => e.stopPropagation()}
        >
          <Checkbox
            checked={isSelected}
            onCheckedChange={checked => onSelectChange(!!checked)}
            className="border-slate-500 data-[state=checked]:bg-[#6E29F6] data-[state=checked]:border-[#6E29F6] w-5 h-5 rounded-md"
          />
        </div>
      )}

      <div className="flex h-full items-center px-5 gap-4">
        <div
          className="w-[68px] h-[68px] rounded-[18px] border flex-shrink-0 flex items-center justify-center transition-colors duration-300"
          style={{
            background:
              isHovered || isSelected
                ? 'linear-gradient(230.86deg, rgba(255, 255, 255, 0.2) 24.17%, rgba(30, 41, 59, 0.36) 94.54%)'
                : 'rgba(31, 41, 55, 0.3)',
            borderColor: isHovered || isSelected ? 'rgba(51, 65, 85, 1)' : 'rgba(51, 65, 85, 0.3)',
            boxShadow:
              isHovered || isSelected ? '0px 0px 20px 1px rgba(0, 0, 0, 0.2) inset' : 'none',
          }}
        >
          <Image src={sidebar5Icon} alt="Workflow" width={28} height={28} className="opacity-80" />
        </div>

        <div className="flex flex-col flex-1 min-w-0 py-1 relative h-full justify-center">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
              onPointerDown={stopDragPointer}
              onClick={e => e.stopPropagation()}
              className="text-[14px] font-medium text-slate-100 bg-slate-900 border border-[#6E29F6] rounded px-2 py-0.5 w-[calc(100%-16px)] focus:outline-none"
            />
          ) : (
            <h3
              onDoubleClick={e => {
                if (isBatchMode) return;
                e.stopPropagation();
                setIsEditing(true);
              }}
              className="text-[14px] font-medium text-slate-100 truncate pr-4 leading-snug"
            >
              {workflow.name}
            </h3>
          )}

          <div className="text-[12px] text-slate-500 mt-1.5 font-normal">
            {workflow.updated_at.includes(':')
              ? workflow.updated_at
              : `最后更新于 ${workflow.updated_at}`}
          </div>

          {/* Hover actions - disabled during batch mode */}
          {!isBatchMode && (
            <div
              onPointerDown={stopDragPointer}
              onClick={e => e.stopPropagation()}
              className={`absolute bottom-2.5 right-0 flex items-center gap-1 transition-opacity duration-200
              ${isHovered || isSelected ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}
            >
              <VTooltip content="重命名">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    setIsEditing(true);
                  }}
                  className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                >
                  <Pencil size={14} />
                </button>
              </VTooltip>
              <VTooltip content="下载">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onDownload();
                  }}
                  className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                >
                  <Download size={14} />
                </button>
              </VTooltip>
              <VTooltip content="删除">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="w-6 h-6 flex items-center justify-center text-[#EF4444] hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </VTooltip>
              <VTooltip content="复制">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onCopy();
                  }}
                  className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                >
                  <Copy size={14} />
                </button>
              </VTooltip>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
