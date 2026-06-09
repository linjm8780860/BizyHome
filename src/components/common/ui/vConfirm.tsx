'use client';
import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/common/ui/dialog';
import { X } from 'lucide-react';
import React from 'react';

interface ConfirmProps {
  message: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss?: () => void;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
  isClickMode?: boolean;
  className?: string;
  open: boolean;
  showCancel?: boolean;
}

const ConfirmModal = ({
  message,
  onConfirm,
  onCancel,
  onDismiss,
  confirmColor = 'bg-[#6D28D9]',
  confirmText = '确认',
  cancelText = '取消',
  isClickMode = true,
  className,
  open,
  showCancel = true,
}: ConfirmProps) => {
  const handleOpenChange = (open: boolean) => {
    // 如果 isClickMode 为 false，则禁止点击背景关闭
    if (!open && isClickMode) {
      onCancel();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={`bg-[#2A2A2A] w-[90%] sm:w-[80%] max-w-md p-4 pt-6 z-[999] ${className}`}
        hideCloseButton
      >
        <DialogTitle className="sr-only">确认框</DialogTitle>
        <button
          onClick={onDismiss}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
        >
          <X className="h-4 w-4 text-white" />
          <span className="sr-only">Close</span>
        </button>
        <div className="text-white mb-6 text-sm sm:text-base">{message}</div>
        <div className="flex justify-end gap-3">
          {showCancel && (
            <Button
              onClick={onCancel}
              className="px-3 py-1.5 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
              size="sm"
            >
              {cancelText}
            </Button>
          )}
          <Button
            onClick={onConfirm}
            className={`px-3 py-1.5 text-sm text-white rounded ${confirmColor} hover:${confirmColor}/80`}
            size="sm"
          >
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface ConfirmOptions {
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
  isClickMode?: boolean;
  className?: string;
  showCancel?: boolean;
}

import { GlobalModalRegistry } from '@/lib/globalModal';

export const vConfirm = (
  message: React.ReactNode,
  options: ConfirmOptions = {}
): Promise<boolean | undefined> => {
  return new Promise(resolve => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    let isResolved = false;

    const handleConfirm = () => {
      if (isResolved) return;
      isResolved = true;
      cleanup();
      resolve(true);
    };

    const handleCancel = () => {
      if (isResolved) return;
      isResolved = true;
      cleanup();
      resolve(false);
    };

    const handleDismiss = () => {
      if (isResolved) return;
      isResolved = true;
      cleanup();
      resolve(undefined);
    };

    const cleanup = () => {
      unregister();
      root.unmount();
      document.body.removeChild(container);
    };

    // 注册到全局清理中心，导航时自动执行 handleDismiss
    const unregister = GlobalModalRegistry.register(handleDismiss);

    const ConfirmComponent = () => {
      return (
        <ConfirmModal
          message={message}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          onDismiss={handleDismiss}
          confirmText={options.confirmText}
          cancelText={options.cancelText}
          confirmColor={options.confirmColor}
          isClickMode={options.isClickMode}
          className={options.className}
          open={true}
          showCancel={options.showCancel}
        />
      );
    };

    // 渲染确认框
    root.render(<ConfirmComponent />);
  });
};
