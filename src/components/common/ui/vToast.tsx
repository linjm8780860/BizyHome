'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// ==================== Types ====================

export type ToastStatus = 'success' | 'error' | 'warning';

export interface VToastProps {
  message: string; // 提示消息内容
  status?: ToastStatus; // 提示类型（success | error | warning 等），默认 success
  className?: string; // 自定义类名，用于自定义样式
  duration?: number; // 显示时长（ms），默认 2000；<=0 表示不自动关闭
  maxWidth?: number; // 最大宽度，单位像素，默认 400px
  onClose?: () => void; // Toast 关闭时触发的回调
}

interface ToastInstance {
  id: string;
  close: () => void;
  update: (props: Partial<VToastProps>) => void;
}

interface ToastData {
  id: string;
  props: VToastProps;
}

// ==================== Config ====================

const statusConfig = {
  success: { icon: CheckCircle, iconColor: 'text-[#1EFF8B]' },
  error: { icon: XCircle, iconColor: 'text-[#FF6B6B]' },
  warning: { icon: AlertTriangle, iconColor: 'text-[#FFD93D]' },
} as const;

// ==================== Utils ====================

/**
 * 生成唯一的 toast ID
 * 使用 crypto.randomUUID() (浏览器原生支持)，降级到 Date.now() + random
 */
function generateToastId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `toast-${crypto.randomUUID()}`;
  }
  // 降级方案：时间戳 + 随机数
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

// ==================== Global Store ====================

/**
 * Toast Store - 使用 useSyncExternalStore 模式
 * 使用 removedIds Set 防止重复调用 onClose，避免 mutable mutation
 * 添加 toast 去重功能，相同 message + status 只显示一条
 */
const toastStore = {
  toasts: [] as ToastData[],
  listeners: new Set<() => void>(),
  removedIds: new Set<string>(),

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  },

  notify() {
    this.listeners.forEach(listener => listener());
  },

  // 生成去重 key（message + status）
  getDedupKey(toast: ToastData): string {
    return `${toast.props.message}|${toast.props.status}`;
  },

  addToast(toast: ToastData) {
    // 检查是否已存在相同的 toast
    const dedupKey = this.getDedupKey(toast);
    const exists = this.toasts.some(t => this.getDedupKey(t) === dedupKey);

    if (exists) {
      return; // 已存在相同的 toast，不添加
    }

    this.toasts = [...this.toasts, toast];
    this.notify();
  },

  updateToast(id: string, newProps: Partial<VToastProps>) {
    const index = this.toasts.findIndex(t => t.id === id);
    if (index > -1) {
      this.toasts = [
        ...this.toasts.slice(0, index),
        { ...this.toasts[index], props: { ...this.toasts[index].props, ...newProps } },
        ...this.toasts.slice(index + 1),
      ];
      this.notify();
    }
  },

  removeToast(id: string, onClose?: () => void) {
    // 防止重复调用 onClose
    if (this.removedIds.has(id)) return;
    this.removedIds.add(id);

    onClose?.();
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.notify();

    // 清理 removedIds（延迟清理，确保动画完成）
    setTimeout(() => {
      this.removedIds.delete(id);
    }, 500);
  },

  removeAll() {
    this.toasts = [];
    this.removedIds.clear();
    this.notify();
  },

  getSnapshot() {
    return this.toasts;
  },
};

// ==================== Single Toast ====================

const VToast: React.FC<{
  toast: ToastData;
  onRemove: (id: string, onClose?: () => void) => void;
}> = React.memo(({ toast, onRemove }) => {
  const { id, props } = toast;
  const {
    message,
    status = 'success',
    className,
    duration = 2000,
    maxWidth = 400,
    onClose,
  } = props;
  const config = statusConfig[status];
  const Icon = config.icon;
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasTriggeredRef = useRef(false);
  const onCloseRef = useRef(onClose);

  // 保持 onClose 最新但不触发 effect 重新执行
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (duration > 0 && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      timerRef.current = setTimeout(() => {
        onRemove(id, onCloseRef.current);
      }, duration);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [id, duration, onRemove]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{
        opacity: 0,
        y: -20,
        scale: 0.95,
        transition: { duration: 0.2 },
      }}
      transition={{
        type: 'spring',
        stiffness: 500,
        damping: 30,
        mass: 1,
      }}
      className={cn(
        'flex items-center gap-2 px-[27px] py-[13px] rounded-[7px] border shadow-lg',
        'bg-[linear-gradient(0deg,rgba(175,135,255,0.1),rgba(175,135,255,0.1)),linear-gradient(0deg,rgba(0,0,0,0.45),rgba(0,0,0,0.45)),rgba(255,255,255,0.05)]',
        'border-[rgba(171,129,255,0.3)]',
        'shadow-[0px_0px_15px_rgba(255,255,255,0.15)]',
        className
      )}
      style={{ maxWidth }}
    >
      <Icon className={cn('w-[14.78px] h-[14.78px] flex-shrink-0', config.iconColor)} />
      <span className="text-white text-[16px] font-normal text-center line-clamp-2">{message}</span>
    </motion.div>
  );
});

VToast.displayName = 'VToast';

// ==================== Container ====================

const VToastContainer: React.FC = () => {
  const toasts = useSyncExternalStore(
    listener => toastStore.subscribe(listener),
    () => toastStore.toasts,
    () => [] as ToastData[]
  );

  const handleRemove = React.useCallback((id: string, onClose?: () => void) => {
    toastStore.removeToast(id, onClose);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-0 right-0 z-[9999] flex flex-col items-center gap-2 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: -20, scale: 0.95, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, y: 0, scale: 1, height: 'auto', marginBottom: 8 }}
            exit={{ opacity: 0, y: -20, scale: 0.95, height: 0, marginBottom: 0 }}
            transition={{
              type: 'spring',
              stiffness: 500,
              damping: 30,
              mass: 1,
            }}
            className="pointer-events-auto w-fit max-w-full"
          >
            <VToast toast={toast} onRemove={handleRemove} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// ==================== Manager ====================

class VToastManager {
  private container: HTMLElement | null = null;
  private root: ReturnType<typeof createRoot> | null = null;
  private isInitialized = false;

  private render() {
    if (!this.container) return;
    if (!this.root) {
      this.root = createRoot(this.container);
    }
    if (!this.isInitialized) {
      this.root.render(<VToastContainer />);
      this.isInitialized = true;
    }
  }

  private getContainer() {
    if (typeof document === 'undefined') return null;
    if (!this.container) {
      this.container = document.createElement('div');
      document.body.appendChild(this.container);
    }
    return this.container;
  }

  show(props: VToastProps): ToastInstance {
    const id = generateToastId();
    this.getContainer();

    const instance: ToastInstance = {
      id,
      close: () => toastStore.removeToast(id, props.onClose),
      update: (newProps: Partial<VToastProps>) => {
        toastStore.updateToast(id, newProps);
      },
    };

    toastStore.addToast({ id, props });
    this.render();

    return instance;
  }

  success(message: string, options?: Omit<VToastProps, 'message' | 'status'>) {
    return this.show({ message, status: 'success', ...options });
  }

  error(message: string, options?: Omit<VToastProps, 'message' | 'status'>) {
    return this.show({ message, status: 'error', ...options });
  }

  warning(message: string, options?: Omit<VToastProps, 'message' | 'status'>) {
    return this.show({ message, status: 'warning', ...options });
  }

  dismiss(id?: string) {
    if (id) {
      toastStore.removeToast(id);
    } else {
      toastStore.removeAll();
    }
  }

  // 清理 container（可选调用）
  dispose() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
    this.container = null;
    this.root = null;
    this.isInitialized = false;
  }
}

// ==================== Export ====================

export const vToast = new VToastManager();
export default vToast;
