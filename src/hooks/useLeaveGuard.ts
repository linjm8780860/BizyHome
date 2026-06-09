'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { vConfirm } from '@/components/vConfirm';

const DEFAULT_MESSAGE = '确定要离开吗？未保存的数据可能会丢失。';

type GuardedNavigationOptions = {
  bypass?: boolean;
  scroll?: boolean;
};

type UseLeaveGuardOptions = {
  enabled: boolean;
  message?: string;
  router?: AppRouterInstance;
  onBeforeLeave?: () => void;
  confirmOptions?: NonNullable<Parameters<typeof vConfirm>[1]>;
};

const shouldIgnoreClick = (event: MouseEvent) => {
  if (event.defaultPrevented) return true;
  if (event.button !== 0) return true;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return true;
  return false;
};

const isSamePageAnchor = (url: URL) => {
  return (
    url.origin === window.location.origin &&
    url.pathname === window.location.pathname &&
    url.search === window.location.search &&
    url.hash !== ''
  );
};

export function useLeaveGuard({
  enabled,
  message = DEFAULT_MESSAGE,
  router,
  onBeforeLeave,
  confirmOptions,
}: UseLeaveGuardOptions) {
  const enabledRef = useRef(enabled);
  const messageRef = useRef(message);
  const routerRef = useRef(router);
  const onBeforeLeaveRef = useRef(onBeforeLeave);
  const confirmOptionsRef = useRef(confirmOptions);
  const confirmingRef = useRef(false);
  const bypassRef = useRef(false);
  const guardUrlRef = useRef('');

  useEffect(() => {
    enabledRef.current = enabled;
    messageRef.current = message;
    routerRef.current = router;
    onBeforeLeaveRef.current = onBeforeLeave;
    confirmOptionsRef.current = confirmOptions;
    if (enabled && typeof window !== 'undefined') {
      guardUrlRef.current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    }
  }, [enabled, message, router, onBeforeLeave, confirmOptions]);

  const bypassOnce = useCallback(() => {
    bypassRef.current = true;
    window.setTimeout(() => {
      bypassRef.current = false;
    }, 1000);
  }, []);

  const markSaved = useCallback(() => {
    enabledRef.current = false;
  }, []);

  const confirmLeave = useCallback(async () => {
    if (!enabledRef.current || bypassRef.current) return true;
    if (confirmingRef.current) return false;

    confirmingRef.current = true;
    try {
      const confirmed = await vConfirm(messageRef.current, {
        confirmText: '离开',
        cancelText: '留下',
        confirmColor: 'bg-red-600',
        ...confirmOptionsRef.current,
      });

      if (confirmed) {
        onBeforeLeaveRef.current?.();
      }

      return confirmed === true;
    } finally {
      confirmingRef.current = false;
    }
  }, []);

  const guardedPush = useCallback(
    async (href: string, options?: GuardedNavigationOptions) => {
      const activeRouter = routerRef.current;
      if (!activeRouter) return false;

      if (!options?.bypass && !(await confirmLeave())) return false;

      bypassOnce();
      activeRouter.push(href, { scroll: options?.scroll });
      return true;
    },
    [bypassOnce, confirmLeave]
  );

  const guardedReplace = useCallback(
    async (href: string, options?: GuardedNavigationOptions) => {
      const activeRouter = routerRef.current;
      if (!activeRouter) return false;

      if (!options?.bypass && !(await confirmLeave())) return false;

      bypassOnce();
      activeRouter.replace(href, { scroll: options?.scroll });
      return true;
    },
    [bypassOnce, confirmLeave]
  );

  const guardedBack = useCallback(
    async (options?: Pick<GuardedNavigationOptions, 'bypass'>) => {
      const activeRouter = routerRef.current;
      if (!activeRouter) return false;

      if (!options?.bypass && !(await confirmLeave())) return false;

      bypassOnce();
      activeRouter.back();
      return true;
    },
    [bypassOnce, confirmLeave]
  );

  const guardedClose = useCallback(
    async (close: () => void, options?: Pick<GuardedNavigationOptions, 'bypass'>) => {
      if (!options?.bypass && !(await confirmLeave())) return false;

      bypassOnce();
      close();
      return true;
    },
    [bypassOnce, confirmLeave]
  );

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!enabledRef.current || bypassRef.current) return;

      event.preventDefault();
      event.returnValue = messageRef.current;
      return messageRef.current;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    let allowNextPop = false;

    const handlePopState = async (event: PopStateEvent) => {
      if (!enabledRef.current || bypassRef.current || allowNextPop) {
        allowNextPop = false;
        return;
      }

      event.stopImmediatePropagation();
      const restoreUrl =
        guardUrlRef.current ||
        `${window.location.pathname}${window.location.search}${window.location.hash}`;
      window.history.pushState({ ...window.history.state }, '', restoreUrl);
      if (await confirmLeave()) {
        allowNextPop = true;
        bypassOnce();
        window.history.back();
      }
    };

    window.addEventListener('popstate', handlePopState, true);
    return () => {
      window.removeEventListener('popstate', handlePopState, true);
    };
  }, [bypassOnce, confirmLeave, enabled, router]);

  useEffect(() => {
    const handleDocumentClick = async (event: MouseEvent) => {
      if (!enabledRef.current || bypassRef.current || shouldIgnoreClick(event)) return;

      const target = event.target as Element | null;
      const link = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link) return;

      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;

      const href = link.getAttribute('href');
      if (!href || href.startsWith('mailto:') || href.startsWith('tel:')) return;

      const url = new URL(href, window.location.href);
      if (isSamePageAnchor(url)) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (await confirmLeave()) {
        bypassOnce();
        if (url.origin === window.location.origin && routerRef.current) {
          routerRef.current.push(`${url.pathname}${url.search}${url.hash}`);
        } else {
          window.location.href = url.href;
        }
      }
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [bypassOnce, confirmLeave]);

  return useMemo(
    () => ({
      confirmLeave,
      guardedPush,
      guardedReplace,
      guardedBack,
      guardedClose,
      markSaved,
    }),
    [confirmLeave, guardedBack, guardedClose, guardedPush, guardedReplace, markSaved]
  );
}

export function useDirtySnapshot<T>(value: T, active = true) {
  const serializedValue = useMemo(() => stableStringify(value), [value]);
  const baselineRef = useRef(serializedValue);
  const valueRef = useRef(value);
  const [, forceUpdate] = useState(0);

  valueRef.current = value;

  const resetBaseline = useCallback((nextValue?: T) => {
    baselineRef.current = stableStringify(nextValue === undefined ? valueRef.current : nextValue);
    forceUpdate(count => count + 1);
  }, []);

  return {
    isDirty: active && baselineRef.current !== serializedValue,
    resetBaseline,
  };
}

export function stableStringify(value: unknown): string {
  const seen = new WeakSet<object>();

  const normalize = (input: unknown): unknown => {
    if (input === undefined) return null;
    if (input === null || typeof input !== 'object') return input;

    if (input instanceof Date) return input.toISOString();

    if (seen.has(input)) return null;
    seen.add(input);

    if (Array.isArray(input)) {
      return input.map(item => normalize(item));
    }

    const record = input as Record<string, unknown>;
    return Object.keys(record)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        if (typeof record[key] !== 'function') {
          acc[key] = normalize(record[key]);
        }
        return acc;
      }, {});
  };

  return JSON.stringify(normalize(value));
}
