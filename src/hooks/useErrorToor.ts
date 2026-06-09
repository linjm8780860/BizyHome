import { useEffect, useRef, useCallback } from 'react';
import type React from 'react';
import { useErrorTourStore } from '@/store/errorToorStore';

interface UseErrorTourOptions {
  selectorId: string;
  enabled?: boolean; // 是否启用error tour，默认true
}

interface UseErrorTourReturn {
  // 样式控制变量
  isVisible: boolean; // tour是否显示
  shouldShowTour: boolean; // 是否应该显示tour（综合各种条件）

  // 控制方法
  showTour: () => void; // 显示tour
  hideTour: () => void; // 隐藏tour
  triggerTour: () => void; // 手动触发tour
  resetTour: () => void; // 重置tour状态
  setErrorTourContent: (content: React.ReactNode) => void; // 设置错误tour内容
}

export function useErrorTour(options: UseErrorTourOptions): UseErrorTourReturn {
  const { selectorId, enabled = true } = options;

  const { isVisible, isSkipped, setTourVisible, resetSkip, setErrorTourContent } =
    useErrorTourStore();

  // 本地状态
  const isElementRegisteredRef = useRef(false);

  // 检查元素是否存在并注册
  const registerElement = useCallback(() => {
    if (!enabled || !selectorId) {
      isElementRegisteredRef.current = false;
      return false;
    }

    const element = document.getElementById(selectorId);
    if (!element) {
      console.warn(`[useErrorTour] Element with id "${selectorId}" not found`);
      isElementRegisteredRef.current = false;
      return false;
    }

    isElementRegisteredRef.current = true;
    return true;
  }, [enabled, selectorId]);

  // 初始化注册元素
  useEffect(() => {
    registerElement();
  }, [registerElement]);

  // 监听工作流失败事件
  useEffect(() => {
    if (!enabled || !isElementRegisteredRef.current) return;

    const handleWorkflowError = () => {
      if (enabled && !isSkipped) {
        // 显示tour，启用自动关闭
        setTourVisible(true, true);
      }
    };

    window.addEventListener('workflow-error', handleWorkflowError);
    return () => {
      window.removeEventListener('workflow-error', handleWorkflowError);
    };
  }, [enabled, isSkipped, setTourVisible]);

  // 显示tour
  const showTour = useCallback(() => {
    if (isElementRegisteredRef.current) {
      setTourVisible(true, true);
    }
  }, [setTourVisible]);

  // 隐藏tour
  const hideTour = useCallback(() => {
    setTourVisible(false, false);
  }, [setTourVisible]);

  // 手动触发tour
  const triggerTour = useCallback(() => {
    if (isElementRegisteredRef.current) {
      resetSkip(); // 重置跳过状态
      setTourVisible(true, true, selectorId); // 显示tour并启用自动关闭，传递selectorId
    }
  }, [resetSkip, selectorId, setTourVisible]);

  // 重置tour状态
  const resetTour = useCallback(() => {
    resetSkip();
  }, [resetSkip]);

  // 计算是否应该显示tour
  const shouldShowTour = enabled && isElementRegisteredRef.current && isVisible && !isSkipped;

  return {
    // 样式控制变量
    isVisible,
    shouldShowTour,

    // 控制方法
    showTour,
    hideTour,
    triggerTour,
    resetTour,
    setErrorTourContent,
  };
}

/**
 * 触发错误tour的工具函数
 * 在工作流执行失败的地方调用此函数
 */
export function triggerErrorTour() {
  window.dispatchEvent(new CustomEvent('workflow-error'));
}
