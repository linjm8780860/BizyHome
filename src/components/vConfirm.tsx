'use client';
import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/button';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cn } from '@/utils/utils';
import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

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
  overlayClassName?: string;
  open: boolean;
  showCancel?: boolean;
  showClose?: boolean;
  confirmCountdownSeconds?: number;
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
  overlayClassName,
  open,
  showCancel = true,
  showClose = true,
  confirmCountdownSeconds = 0,
}: ConfirmProps) => {
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!open || confirmCountdownSeconds <= 0) {
      setCountdown(0);
      return;
    }

    let remaining = confirmCountdownSeconds;
    setCountdown(remaining);
    const timer = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [open, confirmCountdownSeconds]);

  const handleConfirmClick = () => {
    if (countdown > 0) return;
    onConfirm();
  };

  const handleOpenChange = (open: boolean) => {
    // 如果 isClickMode 为 false，则禁止点击背景关闭
    if (!open && isClickMode) {
      onCancel();
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            'fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            overlayClassName
          )}
        />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg',
            'bg-[#2A2A2A] w-[90%] sm:w-[80%] max-w-md p-4 pt-6',
            className
          )}
        >
          <DialogPrimitive.Title className="sr-only">确认框</DialogPrimitive.Title>
          {showClose && (
            <button
              onClick={onDismiss}
              className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
            >
              <X className="h-4 w-4 text-white" />
              <span className="sr-only">Close</span>
            </button>
          )}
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
              onClick={handleConfirmClick}
              disabled={countdown > 0}
              className={`px-3 py-1.5 text-sm text-white rounded ${confirmColor} hover:${confirmColor}/80 disabled:opacity-60 disabled:cursor-not-allowed`}
              size="sm"
            >
              {countdown > 0 ? `${confirmText} (${countdown}s)` : confirmText}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

interface ConfirmOptions {
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
  isClickMode?: boolean;
  className?: string;
  overlayClassName?: string;
  showCancel?: boolean;
  showClose?: boolean;
  confirmCountdownSeconds?: number;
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
          overlayClassName={options.overlayClassName}
          open={true}
          showCancel={options.showCancel}
          showClose={options.showClose}
          confirmCountdownSeconds={options.confirmCountdownSeconds}
        />
      );
    };

    // 渲染确认框
    root.render(<ConfirmComponent />);
  });
};
