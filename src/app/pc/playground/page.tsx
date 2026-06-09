'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import bizyairSloganBg from '@/assets/images/bizyair-slogan-bg.png';
import GroupIcon from '@/assets/images/playground/Group.svg';
import { cn } from '@/lib/utils';
import { PlaygroundShell } from '@/components/playground/shell/PlaygroundShell';
import { usePlaygroundStore } from '@/components/playground/store/playgroundStore';
import { playgroundService } from '@/services/playgroundService';
import { usePlaygroundHistoryStore } from '@/components/playground/store/usePlaygroundHistoryStore';
import { AnimatePresence, motion } from 'framer-motion';
import { PlaygroundHistoryContainer } from '@/components/playground/widgets/history/PlaygroundHistoryContainer';
import { HistoryFilterWidget } from '@/components/playground/widgets/history/HistoryFilterWidget';
import { BackToBottomButton } from '@/components/playground/widgets/history/BackToBottomButton';
import { PlaygroundListItem } from '@/components/playground/types';
import { useHistoryAccess } from '@/components/playground/hooks/useHistoryAccess';

export default function PlaygroundPage() {
  const { setSchema, setModels, setIsLoadingModels, taskType, setTaskType, clearDraftState } =
    usePlaygroundStore();
  const bootstrapStatus = usePlaygroundHistoryStore(state => state.bootstrapStatus);
  const baseHasHistory = usePlaygroundHistoryStore(state => state.baseHasHistory);
  const { authResolved, canRequestHistory } = useHistoryAccess();

  // 提取过滤状态以判断是否是因过滤导致的空数据
  const filterStartTime = usePlaygroundHistoryStore(state => state.filterStartTime);
  const filterEndTime = usePlaygroundHistoryStore(state => state.filterEndTime);
  const filterMediaType = usePlaygroundHistoryStore(state => state.filterMediaType);
  const hasActiveFilters =
    filterStartTime !== undefined || filterEndTime !== undefined || filterMediaType !== undefined;

  const isBootstrappingHistory =
    !authResolved ||
    (canRequestHistory &&
      baseHasHistory === null &&
      (bootstrapStatus === 'idle' || bootstrapStatus === 'loading' || bootstrapStatus === 'guest'));
  const showFilterWidget = canRequestHistory && (baseHasHistory === true || hasActiveFilters);
  const showCenteredEmpty =
    authResolved &&
    (!canRequestHistory ||
      (bootstrapStatus === 'ready' && baseHasHistory === false && !hasActiveFilters));

  const initializedRef = useRef(false);

  // 滚动与缩略框状态
  const [scrollContainer, setScrollContainer] = useState<HTMLDivElement | null>(null);
  const [showFullLayer, setShowFullLayer] = useState(true);
  const [userForced, setUserForced] = useState(false);
  const forcedScrollPos = useRef(0);
  const isAutoScrollingRef = useRef(true);
  const isSmoothScrollingRef = useRef(false);

  const getMediaTypeFromUrl = () => {
    const url = new URL(window.location.href);
    const mediaType = url.searchParams.get('media_type');
    return mediaType === 'video' ? 'video' : 'image';
  };

  const syncMediaTypeToUrl = (type: 'image' | 'video') => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('media_type') === type) return;
    url.searchParams.set('media_type', type);
    window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);
  };

  // 处理从外部（如个人中心）带过来的场景还原参数
  useEffect(() => {
    const handleRestoreFromUrl = async () => {
      const urlParams = new URL(window.location.href).searchParams;
      const restoreId = urlParams.get('restore_output_id');
      if (!restoreId) return;

      try {
        const { clientFetch } = await import('@/utils/clientFetch');
        const res = await clientFetch(`/w/v1/playground/task/${restoreId}/params`, {
          method: 'GET',
        });

        if (res?.data) {
          const dummyTask = {
            media_type: res.data.media_type,
            request_params:
              typeof res.data.params === 'string'
                ? res.data.params
                : JSON.stringify(res.data.params),
          };

          await usePlaygroundStore.getState().restoreFromTask(dummyTask);

          // 清除 URL 上的参数，避免刷新重复加载
          const newUrl = new URL(window.location.href);
          newUrl.searchParams.delete('restore_output_id');
          window.history.replaceState(
            null,
            '',
            `${newUrl.pathname}?${newUrl.searchParams.toString()}`
          );
        }
      } catch (e) {
        console.error('Failed to restore task params:', e);
      }
    };

    handleRestoreFromUrl();
  }, []);

  useEffect(() => {
    usePlaygroundHistoryStore.getState().initRatioCache(new Map());
    return () => {
      clearDraftState();
      usePlaygroundHistoryStore.getState().destroyRatioCache();
    };
  }, [clearDraftState]);

  useEffect(() => {
    const fetchData = async (type: 'image' | 'video') => {
      syncMediaTypeToUrl(type);
      setIsLoadingModels(true);
      try {
        const mediaType = type === 'video' ? 'VIDEO' : 'IMAGE';
        const fetchedModels = await playgroundService.getModels(mediaType);
        setModels(fetchedModels);
        if (fetchedModels.length > 0) {
          // Defaults to the first loaded schema/model ONLY if current schema is missing or invalid
          const currentSchema = usePlaygroundStore.getState().schema;
          const hasMatchingModel = fetchedModels.find(
            (m: PlaygroundListItem) => m.model_name === currentSchema?.model_name
          );
          if (!hasMatchingModel) {
            setSchema(fetchedModels[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch models', err);
      } finally {
        setIsLoadingModels(false);
      }
    };

    if (!initializedRef.current) {
      const initialType = getMediaTypeFromUrl();
      initializedRef.current = true;

      if (initialType !== taskType) {
        setTaskType(initialType);
        return;
      }
      fetchData(initialType);
      return;
    }

    // Re-fetch when taskType changes strictly from the UI toggles
    fetchData(taskType);
  }, [taskType, setTaskType, setModels, setSchema, setIsLoadingModels]);

  const handleScroll = () => {
    const el = scrollContainer;
    if (!el || isAutoScrollingRef.current) return;

    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;

    if (isAtBottom && !showFullLayer) {
      setShowFullLayer(true);
      setUserForced(false);
    } else if (!isAtBottom) {
      if (isSmoothScrollingRef.current) return;
      if (userForced) {
        if (Math.abs(el.scrollTop - forcedScrollPos.current) > 80) {
          setUserForced(false);
          setShowFullLayer(false);
        }
      } else {
        if (showFullLayer) setShowFullLayer(false);
      }
    }

    window.dispatchEvent(new CustomEvent('playground-scroll', { detail: { isAtBottom } }));
  };

  useEffect(() => {
    const handleScrollToBottom = (e?: any) => {
      const isSmooth = e?.detail?.behavior !== 'auto' && e?.detail?.immediate !== true;
      if (scrollContainer) {
        if (!isSmooth) {
          scrollContainer.scrollTo({
            top: scrollContainer.scrollHeight + 1000,
            behavior: 'auto',
          });
          return;
        }

        const targetTop = scrollContainer.scrollHeight;
        const startTop = scrollContainer.scrollTop;
        const distance = targetTop - startTop;
        if (distance <= 0) return;

        isSmoothScrollingRef.current = true;
        const startTime = performance.now();
        const duration = Math.min(1200, Math.max(600, distance * 0.25));

        const animateScroll = (timestamp: number) => {
          const elapsed = timestamp - startTime;
          const progress = Math.min(elapsed / duration, 1);

          const ease =
            progress < 0.5
              ? 8 * progress * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 4) / 2;

          scrollContainer.scrollTop = startTop + distance * ease;

          if (progress < 1) {
            requestAnimationFrame(animateScroll);
          } else {
            isSmoothScrollingRef.current = false;
          }
        };
        requestAnimationFrame(animateScroll);
      }
    };
    window.addEventListener('playground-scroll-to-bottom', handleScrollToBottom);
    return () => window.removeEventListener('playground-scroll-to-bottom', handleScrollToBottom);
  }, [scrollContainer]);

  const handleMiniClick = useCallback(() => {
    setUserForced(true);
    setShowFullLayer(true);
    forcedScrollPos.current = scrollContainer?.scrollTop || 0;
  }, [scrollContainer]);

  useEffect(() => {
    const handler = () => handleMiniClick();
    window.addEventListener('playground-expand-shell', handler);
    return () => window.removeEventListener('playground-expand-shell', handler);
  }, [handleMiniClick]);

  // 页面加载完成后保证全尺寸面板展示（不再强制滚动条跳跃，交由 Virtuoso 内部接管）
  useEffect(() => {
    if (scrollContainer) {
      setShowFullLayer(true);
      // 给列表一点时间完成初始化对齐，在此期间禁止抽离面板
      const timer = setTimeout(() => {
        isAutoScrollingRef.current = false;
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [scrollContainer]);

  return (
    <div className="w-full h-full relative bg-slate-950 flex flex-col justify-end overflow-hidden">
      <AnimatePresence>
        {isBootstrappingHistory && (
          <motion.div
            key="init-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950 pointer-events-none"
          >
            <span className="w-8 h-8 border-[3px] border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          'w-full h-full relative flex flex-col justify-end transition-opacity duration-300',
          isBootstrappingHistory ? 'opacity-0 pointer-events-none' : 'opacity-100'
        )}
      >
        {showCenteredEmpty && (
          <Image
            src={bizyairSloganBg}
            alt="bg"
            className="absolute w-full inset-0 m-auto object-contain object-top opacity-50 pointer-events-none"
          />
        )}

        {/* 历史记录滚动列表区域：空状态时隐藏但保留DOM以触发查询 */}
        <div
          ref={setScrollContainer}
          onScroll={handleScroll}
          className={cn('w-full h-full overflow-y-auto relative z-10')}
        >
          {showFilterWidget && (
            <div className="sticky top-4 right-4 z-50 w-full max-w-[66rem] mx-auto flex justify-end px-4 pointer-events-none mb-[-50px]">
              <div className="pointer-events-auto">
                <HistoryFilterWidget />
              </div>
            </div>
          )}
          <div className="max-w-[66rem] mx-auto pt-10 px-4 min-h-full flex flex-col">
            <PlaygroundHistoryContainer scrollParent={scrollContainer} />
          </div>
        </div>

        {/* 控制栏及无数据 Slogans（合并 DOM，利用 Layout 动画实现从底部到居中的无缝平滑滑翔） */}
        <div
          className={cn(
            'pointer-events-none z-50 flex flex-col items-center w-full absolute inset-0 pb-6 px-4 transition-opacity duration-300',
            isBootstrappingHistory ? 'opacity-0' : 'opacity-100',
            showCenteredEmpty ? 'justify-center -mt-12' : 'justify-end'
          )}
        >
          <AnimatePresence>
            {showCenteredEmpty && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0 } }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="flex flex-col items-center justify-center w-full h-fit pointer-events-none overflow-hidden pb-4"
              >
                <Image src={GroupIcon} alt="GroupIcon" className="w-full h-[200px]" />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            className={cn(
              'pointer-events-auto w-full mx-auto relative transition-all duration-300',
              showFullLayer ? 'max-w-[66rem]' : 'max-w-4xl',
              showCenteredEmpty ? 'px-4' : ''
            )}
          >
            {/* 回到底部悬浮按钮放在此处，保证无论 Compact 还是 Mini Shell 都能相对其定位 */}
            <BackToBottomButton />

            <PlaygroundShell isMini={!showFullLayer} onExpand={handleMiniClick} />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
