import { create } from 'zustand';
import type React from 'react';

interface ErrorTourState {
  isVisible: boolean; // tour是否显示
  isSkipped: boolean; // 是否跳过tour
  currentSelectorId: string | null; // 当前需要高亮的元素ID
  isTriggeredByRun: boolean; // 是否通过点击运行触发
  errorTourContent: React.ReactNode | null; // 错误 tour 自定义内容
  hasShownOnce: boolean; // 是否已经展示过一次

  // 核心方法：设置tour显示状态
  setTourVisible: (visible: boolean, autoClose?: boolean, selectorId?: string) => void;

  // 重置跳过状态
  resetSkip: () => void;

  // 设置是否通过点击运行触发
  setIsTriggeredByRun: (isTriggered: boolean) => void;

  // 设置错误 tour 内容
  setErrorTourContent: (content: React.ReactNode) => void;

  // 标记已展示过一次
  markAsShown: () => void;
}

export const TIME_OUT = 3000;

// localStorage操作
const getSkippedFromStorage = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('skipErrorTour') === 'true';
};

const saveSkippedToStorage = (skipped: boolean): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('skipErrorTour', skipped.toString());
};

const getHasShownOnceFromStorage = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('errorTourShownOnce') === 'true';
};

const saveHasShownOnceToStorage = (shown: boolean): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('errorTourShownOnce', shown.toString());
};

export const useErrorTourStore = create<ErrorTourState>((set, get) => ({
  isVisible: false,
  isSkipped: getSkippedFromStorage(),
  currentSelectorId: null,
  isTriggeredByRun: false,
  errorTourContent: null,
  hasShownOnce: getHasShownOnceFromStorage(),

  // 设置tour显示状态
  setTourVisible: (visible: boolean, autoClose?: boolean, selectorId?: string) => {
    if (visible) {
      // 显示tour
      set({ isVisible: true, currentSelectorId: selectorId || null });
    } else {
      // 隐藏tour
      set({ isVisible: false, currentSelectorId: null });
      // 隐藏时标记为已跳过
      if (!get().isSkipped) {
        set({ isSkipped: true });
        saveSkippedToStorage(true);
      }
    }
  },

  // 重置跳过状态
  resetSkip: () => {
    set({ isSkipped: false });
    saveSkippedToStorage(false);
  },

  // 设置是否通过点击运行触发
  setIsTriggeredByRun: (isTriggered: boolean) => {
    set({ isTriggeredByRun: isTriggered });
  },

  // 设置错误 tour 内容
  setErrorTourContent: (content: React.ReactNode) => {
    set({ errorTourContent: content });
  },

  // 标记已展示过一次
  markAsShown: () => {
    set({ hasShownOnce: true });
    saveHasShownOnceToStorage(true);
  },
}));
