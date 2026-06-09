'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/utils/utils';
import DialogContent from './DialogContent';
import DialogSidebar from './DialogSidebar';
import type { BaseWidgetSelectConfig } from './configs/BaseConfig';

interface SelectDialogProps {
  open: boolean;
  widgetType: string;
  dialogConfig: Record<string, any>;
  config: BaseWidgetSelectConfig;
  onSelect: (result: any) => void;
  onClose: () => void;
}

export default function SelectDialog({
  open,
  widgetType,
  dialogConfig,
  config,
  onSelect,
  onClose,
}: SelectDialogProps) {
  const dialogConfigObj = useMemo(() => config.getConfig(), [config]);
  const allContents = useMemo(() => config.getAllContents(), [config]);
  const contentGroups = useMemo(() => dialogConfigObj.groups, [dialogConfigObj]);
  const showSidebar = allContents.length > 1;

  const [currentContentId, setCurrentContentId] = useState<string>('');

  /** 初始化第一个 content */
  useEffect(() => {
    if (open && allContents.length > 0 && !currentContentId) {
      setCurrentContentId(allContents[0].id);
    }
  }, [open, allContents, currentContentId]);

  /** 切换 Content */
  const handleContentChange = useCallback((contentId: string) => {
    setCurrentContentId(contentId);
  }, []);

  const renderContent = () => {
    if (widgetType === 'model' || widgetType === 'community') {
      return (
        <DialogContent
          key={currentContentId}
          config={config}
          dialogConfig={dialogConfig}
          currentContentId={currentContentId}
          onSelect={onSelect}
          onClose={onClose}
        />
      );
    }
    return <div>Unsupported widget type: {widgetType}</div>;
  };

  const getTitle = () => {
    if (widgetType === 'model') {
      return '选择模型';
    }
    if (widgetType === 'community') {
      return '社区';
    }
    return '选择';
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-radix-popover-content]')) {
      return;
    }
    if (target.closest('[data-dialog-content]')) {
      return;
    }
    onClose();
  };

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  useEffect(() => {
    if (!open) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open, onClose]);

  if (!open) return null;

  const dialogContent = (
    <div
      className="fixed inset-0 z-[99] flex items-center justify-center bg-black/80"
      onClick={handleOverlayClick}
      style={{ top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <div
        data-dialog-content
        className={cn(
          'relative min-w-[90%] h-[85vh] p-0 overflow-hidden bg-slate-900 pt-4',
          'rounded-[16px] custom-shadow',
          'flex flex-col'
        )}
        style={{ zIndex: 10000 }}
        onClick={handleContentClick}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-50 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none text-white hover:text-gray-300"
          aria-label="关闭"
        >
          <X className="h-5 w-5" />
          <span className="sr-only">关闭</span>
        </button>
        <h2 className="sr-only">{getTitle()}</h2>
        <div className="flex flex-row h-full w-full">
          {showSidebar && (
            <DialogSidebar
              contentGroups={contentGroups}
              currentContentId={currentContentId}
              onContentChange={handleContentChange}
            />
          )}
          {renderContent()}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(dialogContent, document.body);
}
