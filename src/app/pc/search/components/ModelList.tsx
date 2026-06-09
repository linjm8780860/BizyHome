'use client';

import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { debounce } from '@/utils/utils';
import { Model } from '../../community/types';
import { useVirtualModelGrid } from '../../community/hooks/useVirtualModelGrid';
import { useSimpleVirtualList } from '../../community/hooks/useSimpleVirtualList';
import SearchItem from './SearchItem';
import { useRouter } from 'next/navigation';
import { usePageState } from '@/store/usePageStore';
import NoMoreData from '@/components/common/NoMoreData';
interface ModelListProps {
  pageName: string;
  keyword: string;
  onReload?: () => void;
}

// 通用的错误处理函数
const handleApiError = (error: any, errorSetter: (msg: string | null) => void) => {
  errorSetter('加载失败，请重试');
};

// 简化异步操作的辅助函数
const safeAwait = async <T,>(promise: Promise<T>): Promise<[null, T] | [Error, null]> => {
  try {
    const data = await promise;
    return [null, data];
  } catch (error) {
    return [error as Error, null];
  }
};
export default function ModelList({ pageName, keyword }: ModelListProps) {
  const { pageStates, getCachedData, updatePageCache, updatePageState } = usePageState();
  // 从缓存或初始状态获取数据
  const cachedData =
    pageStates?.[pageName]?.keyword != keyword
      ? { models: [], currentPage: 1, hasMore: undefined, scrollPosition: 0 }
      : getCachedData(pageName);
  const initialPage = cachedData?.currentPage || pageStates?.[pageName]?.currentPage || 1;
  const [models, setModels] = useState<Model[]>((cachedData as any)?.models || []);
  const [loading, setLoading] = useState(
    !cachedData || !cachedData?.models || cachedData.models.length === 0
  );
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(
    cachedData?.hasMore !== undefined ? cachedData.hasMore : true
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const initialLoadRef = useRef(false);
  const isComponentMounted = useRef(true);
  const loadingRef = useRef(false);
  const prevScrollPositionRef = useRef<number>(cachedData?.scrollPosition || 0);
  const lastSaveTimeRef = useRef<number>(Date.now());
  const lastLoadedPageRef = useRef<number>(initialPage);
  const router = useRouter();

  // 预加载相关状态
  const preloadCache = useRef<Map<string, { data: Model[]; total: number; timestamp: number }>>(
    new Map()
  );
  const preloadingRef = useRef<Set<string>>(new Set());

  const [modelTypes, setModelTypes] = useState<any[]>([
    'LoRA',
    'Controlnet',
    'Checkpoint',
    'VAE',
    'UNet',
    'CLIP',
    'Upscaler',
    'Detection',
    'Other',
  ]);

  // 初始化虚拟网格Hook
  const { gridConfig } = useVirtualModelGrid({
    models,
    containerRef,
    initialScrollTop: cachedData?.scrollPosition || 0,
  });

  // 简单虚拟列表Hook
  const virtualListState = useSimpleVirtualList({
    items: models,
    containerRef,
    itemHeight: gridConfig.itemHeight + 16,
    cols: gridConfig.gridCols,
    overscan: 2,
  });

  // 防抖处理的保存状态函数
  const debouncedSaveStateToCache = useMemo(
    () =>
      debounce(() => {
        if (containerRef.current) {
          const scrollPos = containerRef.current.scrollTop;

          updatePageState(pageName, {
            currentPage,
            scrollPosition: scrollPos,
          });

          if (models.length > 0) {
            console.log('缓存更新:1');
            updatePageCache(pageName, {
              models,
              hasMore,
              currentPage,
              scrollPosition: scrollPos,
            });
          }

          lastSaveTimeRef.current = Date.now();
        }
      }, 200),
    [pageName, currentPage, models, hasMore]
  );

  // 获取模型类型
  const getModelTypes = async () => {
    const res = await clientFetch('/special/community/model_types');
    setModelTypes(res.data.map((e: any) => e.value));
  };

  // 生成预加载缓存key
  const generateCacheKey = useCallback(
    (page: number, types: string[]) => {
      return `${pageName}-${keyword}-${page}-${JSON.stringify(types)}`;
    },
    [pageName, keyword]
  );

  // 预加载函数
  const preloadNextPage = useCallback(
    async (page: number, types: string[]) => {
      const nextPage = page + 1;
      const cacheKey = generateCacheKey(nextPage, types);

      if (preloadingRef.current.has(cacheKey) || preloadCache.current.has(cacheKey)) {
        return;
      }

      preloadingRef.current.add(cacheKey);
      try {
        const url = '/x/v1/bizy_models/community';
        const param: any = {
          keyword: keyword || '',
          model_types: types,
          current: nextPage.toString(),
          page_size: '28',
          sort: 'Auto',
        };

        const res = await clientFetch(url, {
          method: 'get',
          param,
        });

        const preloadedModels = res?.data?.list || [];
        const totalCount = res?.data?.total || 0;

        if (preloadedModels.length > 0) {
          preloadCache.current.set(cacheKey, {
            data: preloadedModels,
            total: totalCount,
            timestamp: Date.now(),
          });
        } else {
          preloadCache.current.set(cacheKey, {
            data: [],
            total: totalCount,
            timestamp: Date.now(),
          });
        }
      } catch {
      } finally {
        preloadingRef.current.delete(cacheKey);
      }
    },
    [pageName, keyword]
  );

  // 获取模型数据
  const fetchModels = useCallback(
    async (page = 1, forceReset = false) => {
      if (!isComponentMounted.current) return;
      console.log('page', page, forceReset);
      if (forceReset && page === 1) {
        setModels([]);
        setHasMore(true);
        setCurrentPage(1);
        if (containerRef.current) {
          containerRef.current.scrollTop = 0;
        }

        preloadCache.current.clear();
        preloadingRef.current.clear();
        updatePageCache(pageName, {
          models: [],
          hasMore: true,
          currentPage: 1,
          scrollPosition: 0,
        });

        updatePageState(pageName, {
          currentPage: 1,
          scrollPosition: 0,
          keyword,
        });
      }

      lastLoadedPageRef.current = page;
      loadingRef.current = true;

      const currentTypes = pageName === 'Model' ? modelTypes : [pageName];
      const currentCacheKey = generateCacheKey(page, currentTypes);
      console.log('keyword', keyword);
      // 检查预加载缓存
      const cachedData = preloadCache.current.get(currentCacheKey);
      if (cachedData && page > 1) {
        const newModels = cachedData.data;
        const totalCount = cachedData.total;

        if (!newModels || newModels.length === 0) {
          setHasMore(false);
          preloadCache.current.delete(currentCacheKey);
          setLoading(false);
          setPageLoading(false);
          loadingRef.current = false;
          return;
        }

        setModels(prevModels => {
          const existingIds = new Set(prevModels.map((m: any) => m.id));
          const uniqueNewModels = newModels.filter((m: any) => !existingIds.has(m.id));
          const combinedModels = [...prevModels, ...uniqueNewModels];

          const newHasMore = combinedModels.length < totalCount;
          setHasMore(newHasMore);

          preloadCache.current.delete(currentCacheKey);

          if (newHasMore) {
            setTimeout(() => {
              preloadNextPage(page, currentTypes);
            }, 100);
          }

          return combinedModels;
        });

        setLoading(false);
        setPageLoading(false);
        loadingRef.current = false;
        return;
      }

      if (page === 1) {
        setLoading(true);
      } else {
        setPageLoading(true);
      }

      const api = () => {
        const url = '/x/v1/bizy_models/community';
        const param: any = {
          keyword: keyword || '',
          model_types: currentTypes,
          current: page.toString(),
          page_size: '28',
          sort: 'Auto',
        };

        return clientFetch(url, {
          method: 'get',
          param,
        });
      };

      const [error, res] = await safeAwait(api());

      const resetLoadingState = () => {
        if (isComponentMounted.current) {
          setLoading(false);
          setPageLoading(false);
        }
        loadingRef.current = false;
      };

      if (error) {
        handleApiError(error, setError);
        resetLoadingState();
        return;
      }

      if (!isComponentMounted.current) {
        resetLoadingState();
        return;
      }

      const newModels = res?.data?.list || [];
      const totalCount = res?.data?.total || 0;

      if (!newModels || newModels.length === 0) {
        if (page === 1) {
          setModels([]);
        }
        setHasMore(false);
        resetLoadingState();
        return;
      }

      let totalLoaded = 0;

      try {
        if (page === 1) {
          setModels(newModels);
          totalLoaded = newModels.length;
        } else {
          setModels(prevModels => {
            const existingIds = new Set(prevModels.map((m: any) => m.id));
            const uniqueNewModels = newModels.filter((m: any) => !existingIds.has(m.id));
            const combinedModels = [...prevModels, ...uniqueNewModels];
            totalLoaded = combinedModels.length;
            return combinedModels;
          });
        }

        const newHasMore = totalLoaded < totalCount;
        setHasMore(newHasMore);

        if (newHasMore && page >= 1) {
          setTimeout(() => {
            preloadNextPage(page, currentTypes);
          }, 500);
        }

        setTimeout(() => {
          if (isComponentMounted.current) {
            const updatedModels = page === 1 ? newModels : [...models, ...newModels];
            updatePageCache(pageName, {
              models: updatedModels,
              hasMore: newHasMore,
              currentPage: page,
            });
          }
        }, 0);
      } catch {
      } finally {
        resetLoadingState();
        if (keyword) {
          router.replace(`/search?keyword=${keyword}`);
        }
      }
    },
    [pageName, keyword, modelTypes, router]
  );

  // 组件挂载和卸载处理
  useEffect(() => {
    isComponentMounted.current = true;

    // 添加消息监听器
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'reload') {
        // 检查是否针对当前页面
        const targetPages = event.data.targetPages;
        if (targetPages && !targetPages.includes(pageName)) {
          return;
        }

        // 重新加载数据
        fetchModels(1, true);
      }
    };

    window.addEventListener('message', handleMessage);

    // 添加beforeunload事件，确保页面刷新或关闭前保存状态
    const handleBeforeUnload = () => {
      if (containerRef.current) {
        const currentScrollPosition = containerRef.current.scrollTop;
        updatePageState(pageName, {
          currentPage,
          scrollPosition: currentScrollPosition,
          keyword,
        });

        if (models.length > 0) {
          console.log('缓存更新:2');
          updatePageCache(pageName, {
            models,
            hasMore,
            currentPage,
            scrollPosition: currentScrollPosition,
          });
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    document.documentElement.style.overflow = 'hidden';

    // 返回清理函数
    return () => {
      isComponentMounted.current = false;
      document.documentElement.style.overflowY = 'auto';

      window.removeEventListener('message', handleMessage);
      window.removeEventListener('beforeunload', handleBeforeUnload);

      // 组件卸载前保存状态
      if (containerRef.current) {
        const currentScrollPosition = containerRef.current.scrollTop;
        updatePageState(pageName, {
          currentPage,
          scrollPosition: currentScrollPosition,
          keyword,
        });

        if (models.length > 0) {
          console.log('缓存更新:3');
          updatePageCache(pageName, {
            models,
            hasMore,
            currentPage,
            scrollPosition: currentScrollPosition,
          });
        }
      }
    };
  }, []);

  // 监听pageName变化，获取模型类型
  useEffect(() => {
    if (pageName === 'Model') {
      getModelTypes();
    }
  }, [pageName]);

  // 初始加载数据
  useEffect(() => {
    if (initialLoadRef.current) return;
    initialLoadRef.current = true;

    // 处理初始加载
    const initializeModelList = async () => {
      // 检查是否有缓存数据
      if (cachedData && cachedData.models && cachedData.models.length > 0) {
        // 恢复hasMore状态
        if (cachedData.hasMore !== undefined) {
          setHasMore(cachedData.hasMore);
        }

        // 确保lastLoadedPageRef与缓存页码同步
        lastLoadedPageRef.current = cachedData.currentPage || 1;

        // 异步恢复滚动位置
        if (cachedData.scrollPosition && containerRef.current) {
          const scrollPosition = cachedData.scrollPosition;
          const restoreScroll = () => {
            if (containerRef.current && isComponentMounted.current) {
              containerRef.current.scrollTop = scrollPosition;
              prevScrollPositionRef.current = scrollPosition;
            }
          };

          // 多次尝试设置滚动位置以确保成功
          restoreScroll();
          setTimeout(restoreScroll, 50);
          setTimeout(restoreScroll, 150);
          setTimeout(restoreScroll, 280);
          setTimeout(restoreScroll, 500);
        }
        return; // 有缓存，不重新加载
      }

      // 无缓存或缓存不匹配，恢复保存的页码和滚动位置
      const savedState = pageStates[pageName];
      console.log('save', savedState);
      if (savedState) {
        // 缓存被清理但状态仍在，强制从第1页开始
        setCurrentPage(1);
        lastLoadedPageRef.current = 1;
        updatePageState(pageName, {
          currentPage: 1,
          scrollPosition: 0,
          keyword,
        });

        // 异步恢复滚动位置
        const scrollPosition = 0;
        const restoreScroll = () => {
          if (containerRef.current && isComponentMounted.current) {
            containerRef.current.scrollTop = scrollPosition;
            prevScrollPositionRef.current = scrollPosition;
          }
        };

        restoreScroll();
        setTimeout(restoreScroll, 50);
        setTimeout(restoreScroll, 150);
        setTimeout(restoreScroll, 280);
        setTimeout(restoreScroll, 500);
      }

      const pageToLoad = 1;

      // 延迟加载数据
      setTimeout(() => {
        if (isComponentMounted.current) {
          fetchModels(pageToLoad, true);
        }
      }, 100);
    };

    // 执行初始化
    initializeModelList();
  }, []);
  // keyword 变更更新缓存
  useEffect(() => {
    if (pageStates?.[pageName]?.keyword !== keyword) {
      router.replace(`/search?keyword=${keyword}`);
    }
  }, [keyword]);
  const handleModelClick = (modelId: string) => {
    // 保存当前状态，然后跳转
    if (containerRef.current) {
      const currentScrollPosition = containerRef.current.scrollTop;

      // 强制同步更新状态和缓存，确保在跳转前完成
      updatePageState(pageName, {
        currentPage,
        scrollPosition: currentScrollPosition,
        keyword,
      });

      // 同步更新完整缓存
      if (models.length > 0) {
        console.log('缓存更新:4');
        updatePageCache(pageName, {
          models,
          hasMore,
          currentPage,
          scrollPosition: currentScrollPosition,
          keyword,
        });
      }
    }

    // 确定模型类型路由参数
    let modelType = 'models';

    switch (pageName) {
      case 'Application':
        modelType = 'app';
        break;
      case 'Workflow':
        modelType = 'models/publicity';
        break;
      case 'Model':
        modelType = 'models/publicity';
        break;
      case 'mcp_results':
        modelType = 'mcp';
        break;
    }

    // 延迟一点再跳转，确保状态已保存
    setTimeout(() => {
      window.open(`/community/${modelType}/${modelId}`, '_blank');
    }, 50);
  };

  if (error) {
    return <div className="p-4 text-red-500">{error}</div>;
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 pr-4 overflow-y-auto overflow-x-hidden scrollbar-custom"
      onScroll={e => {
        virtualListState.handleScroll(e);

        const target = e.currentTarget;
        const isNearBottom =
          target.scrollTop + target.clientHeight >=
          target.scrollHeight - ((gridConfig.itemHeight || 400) + 16) * 2 - 100;
        if (
          isNearBottom &&
          !loadingRef.current &&
          !loading &&
          !pageLoading &&
          hasMore &&
          isComponentMounted.current &&
          models.length > 0 &&
          lastLoadedPageRef.current === currentPage
        ) {
          const nextPage = currentPage + 1;
          if (lastLoadedPageRef.current === currentPage) {
            loadingRef.current = true;
            setCurrentPage(nextPage);
            updatePageState(pageName, {
              currentPage: nextPage,
              scrollPosition: target.scrollTop,
              keyword,
            });
            lastLoadedPageRef.current = nextPage;
            fetchModels(nextPage);
          }
        }

        debouncedSaveStateToCache();
      }}
    >
      {models.length === 0 && !loading ? (
        <div className="flex flex-col items-center justify-center h-full">
          <p className="text-gray-400 mb-4">没有找到相关内容</p>
        </div>
      ) : (
        <div
          className="relative -mx-4"
          style={{
            height: virtualListState.isVirtualized ? virtualListState.totalHeight : 'auto',
          }}
        >
          <div
            className="grid gap-4 p-4"
            style={{
              gridTemplateColumns: `repeat(${gridConfig.gridCols}, 1fr)`,
              width: '100%',
              transform: virtualListState.isVirtualized
                ? `translateY(${virtualListState.offsetY}px)`
                : 'none',
            }}
          >
            {(virtualListState.isVirtualized ? virtualListState.visibleItems : models).map(
              (model, index) => {
                if (!model) return null;

                const actualIndex = virtualListState.isVirtualized
                  ? virtualListState.startIndex + index
                  : index;

                return (
                  <SearchItem
                    key={`${model.id}-${actualIndex}`}
                    item={model}
                    onModelClick={handleModelClick}
                    gridConfig={gridConfig}
                    root={containerRef}
                  />
                );
              }
            )}
          </div>
        </div>
      )}

      {!hasMore && models.length > 0 && <NoMoreData />}
    </div>
  );
}
