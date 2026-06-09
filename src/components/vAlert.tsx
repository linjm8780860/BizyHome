'use client';
import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { X } from 'lucide-react';
import React from 'react';

interface AlertProps {
  message: React.ReactNode;
  onConfirm: () => void;
  confirmText?: string;
  confirmColor?: string;
  isClickMode?: boolean;
  onDismiss?: () => void;
  open: boolean;
}

const AlertModal = ({
  message,
  onConfirm,
  confirmColor = 'bg-[#6D28D9]',
  confirmText = '确认',
  isClickMode = true,
  onDismiss,
  open,
}: AlertProps) => {
  const handleOpenChange = (open: boolean) => {
    // 如果 isClickMode 为 false，则禁止点击背景关闭
    if (!open && isClickMode) {
      onConfirm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-[#2A2A2A] w-[90%] sm:w-[80%] max-w-md p-4 pt-6" hideCloseButton>
        <DialogTitle className="sr-only">提示框</DialogTitle>
        <button
          onClick={onDismiss}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
        >
          <X className="h-4 w-4 text-white" />
          <span className="sr-only">Close</span>
        </button>
        <div className="text-white mb-6 text-sm sm:text-base">{message}</div>
        <div className="flex justify-end">
          <Button
            onClick={onConfirm}
            className={`px-4 py-2 text-sm text-white rounded ${confirmColor} hover:${confirmColor}/80`}
            size="sm"
          >
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface AlertOptions {
  confirmText?: string;
  confirmColor?: string;
  isClickMode?: boolean;
}

import { GlobalModalRegistry } from '@/lib/globalModal';

export const vAlert = (message: React.ReactNode, options: AlertOptions = {}): Promise<void> => {
  return new Promise(resolve => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    let isResolved = false;

    const handleConfirm = () => {
      if (isResolved) return;
      isResolved = true;
      cleanup();
      resolve();
    };

    const cleanup = () => {
      unregister();
      root.unmount();
      document.body.removeChild(container);
    };

    // 注册到全局清理中心，导航时自动执行 handleConfirm
    const unregister = GlobalModalRegistry.register(handleConfirm);

    const AlertComponent = () => {
      return (
        <AlertModal
          message={message}
          onConfirm={handleConfirm}
          confirmText={options.confirmText}
          confirmColor={options.confirmColor}
          isClickMode={options.isClickMode}
          onDismiss={cleanup}
          open={true}
        />
      );
    };

    // 渲染提示框
    root.render(<AlertComponent />);
  });
};
