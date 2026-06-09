'use client';

import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import Image from 'next/image';
import { debounce } from '@/utils/utils';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useUserStore } from '@/store/userStore';
import iconamoonSearchLight from '@/assets/images/iconamoon--search-light.svg';
import { Model } from '../types';
import { Filter } from 'lucide-react';
import { useVirtualModelGrid } from '../hooks/useVirtualModelGrid';
import { useSimpleVirtualList } from '../hooks/useSimpleVirtualList';
import ModelItem from './ModelItem';
import { FilterOptionsGroup, getSelectedCount } from '@/components/common/FilterOptions';
import NoMoreData from '@/components/common/NoMoreData';

interface ModelListProps {
  pageName: string;
  title: string | React.ReactNode;
  mode: string;
  pageState: any;
  updatePageState: (pageName: string, state: any) => void;
  getCachedData: (pageName: string) => any;
  updatePageCache: (pageName: string, data: any) => void;
  uploadButtonText?: string;
  searchPlaceholder?: string;
  modelTypes?: string[];
  onModelClick?: (modelId: string, modelData?: any) => void;
  defaultSelectedModelTypes?: string[]; // 默认选中的模型类型
  defaultSelectedBaseModels?: string[]; // 默认选中的基础模型
  // 批量操作相关props
  selectedModels?: Set<string>;
  isSelectAll?: boolean;
  showBatch?: boolean;
  onModelSelect?: (modelId: string, checked: boolean) => void;
  onSelectAll?: (checked: boolean) => void;
  onSelectAllModels?: (modelIds: string[]) => void;
  onModelsDataChange?: (models: any[]) => void;
  onReload?: () => void;
  extraParams?: Record<string, any>;
  gridConfig?: {
    itemWidth: number;
    itemHeight: number;
    aspectRatio?: number;
  };
  useWindowScroll?: boolean;
  // 自定义渲染和数据获取
  renderItem?: (item: any, index: number) => React.ReactNode;
  headerActions?: React.ReactNode;
  fetchData?: (params: {
    page: number;
    pageSize: number;
    keyword: string;
    sort: string;
    modelTypes: string[];
    baseModels: string[];
  }) => Promise<{ list: any[]; total: number }>;
}

// 通用的错误处理函数
const handleApiError = (
  error: any,
  componentMounted: boolean,
  errorSetter: (msg: string | null) => void
) => {
  if (componentMounted) {
    errorSetter('加载失败，请重试');
  }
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

export default function ModelList({
  pageName,
  title,
  mode,
  pageState,
  updatePageState,
  getCachedData,
  updatePageCache,
  // uploadButtonText = "上传模型",
  searchPlaceholder = '搜索内容...',
  modelTypes = [],
  onModelClick,
  defaultSelectedModelTypes = [],
  defaultSelectedBaseModels = [],
  // 批量操作相关props
  selectedModels,
  isSelectAll,
  showBatch,
  onModelSelect,
  onSelectAll,
  onSelectAllModels,
  onModelsDataChange,
  gridConfig: customGridConfig,
  useWindowScroll = false,
}: ModelListProps) {
  // 从缓存或初始状态获取数据
  const cachedData = getCachedData(pageName);
  const initialPage = cachedData?.currentPage || pageState?.[pageName]?.currentPage || 1;

  const [models, setModels] = useState<any[]>(cachedData?.models || []);
  const [loading, setLoading] = useState(
    !cachedData || !cachedData?.models || cachedData.models.length === 0
  );
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState(cachedData?.keyword || '');
  const [sort, setSort] = useState(
    cachedData?.sort || (pageName === 'official' || pageName === 'workflows' ? 'Auto' : 'Recently')
  );
  const [baseModel] = useState(cachedData?.baseModel || '');
  const [selectedModelTypes, setSelectedModelTypes] = useState<string[]>(
    cachedData?.selectedModelTypes !== undefined
      ? cachedData.selectedModelTypes
      : defaultSelectedModelTypes
  );
  const [selectedBaseModels, setSelectedBaseModels] = useState<string[]>(
    cachedData?.selectedBaseModels !== undefined
      ? cachedData.selectedBaseModels
      : defaultSelectedBaseModels
  );
  const [baseModels, setBaseModels] = useState<{ label: string; value: string }[]>([]);
  const { fetchDictData, dictData } = useUserStore();

  // 使用保存的状态初始化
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
  const baseModelsLoadedRef = useRef(false);
  const lastLoadedPageRef = useRef<number>(initialPage);
  const userManualFilterRef = useRef(false); // 标记用户是否手动修改了筛选条件
  const [hasDraft, setHasDraft] = useState<string | boolean | null>('');

  // 预加载相关状态
  const preloadCache = useRef<Map<string, { data: Model[]; total: number; timestamp: number }>>(
    new Map()
  );
  const preloadingRef = useRef<Set<string>>(new Set()); // 正在预加载的页面
  // const [shouldShowLoading, setShouldShowLoading] = useState(false);
  // const router = useRouter();

  // 初始化虚拟网格Hook
  const {
    gridConfig: internalGridConfig,
    layoutReady, // 布局是否就绪
    // virtualConfig,
    // handleScroll: handleVirtualScroll,
    // getVisibleItems,
  } = useVirtualModelGrid({
    models,
    containerRef,
    initialScrollTop: cachedData?.scrollPosition || 0,
    onScrollPositionChange: () => {
      debouncedSaveStateToCache();
    },
  });
  // 合并配置，确保 gridCols 存在且类型正确
  const gridConfig = useMemo(() => {
    return {
      ...internalGridConfig,
      ...(customGridConfig || {}),
    };
  }, [internalGridConfig, customGridConfig]);

  // 简单虚拟列表Hook
  const virtualListState = useSimpleVirtualList({
    items: models,
    containerRef,
    itemHeight: gridConfig.itemHeight + 16, // 包含gap
    cols: gridConfig.gridCols,
    overscan: 2, // 缓冲 2 行
    initialScrollTop: cachedData?.scrollPosition || pageState?.[pageName]?.scrollPosition || 0,
  });
  // 批量操作相关状态
  // const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());
  // const [isSelectAll, setIsSelectAll] = useState(false);
  // const [showBatch, setShowBatch] = useState(false);
  // const [batchDeleteLoading, setBatchDeleteLoading] = useState(false);

  // 防抖处理的保存状态函数
  const debouncedSaveStateToCache = useMemo(
    () =>
      debounce(() => {
        if (containerRef.current) {
          const scrollPos = containerRef.current.scrollTop;

          // 更新状态
          updatePageState(pageName, {
            currentPage,
            scrollPosition: scrollPos,
            keyword,
            sort,
            baseModel,
            selectedModelTypes,
            selectedBaseModels,
          });

          // 同时更新完整缓存数据，确保滚动位置在两个地方都保存
          if (models.length > 0) {
            updatePageCache(pageName, {
              models,
              hasMore,
              currentPage,
              scrollPosition: scrollPos,
              keyword,
              sort,
              baseModel,
              selectedModelTypes,
              selectedBaseModels,
              hasDraft,
            });
          }

          lastSaveTimeRef.current = Date.now();
        }
      }, 200),
    [
      pageName,
      currentPage,
      sort,
      baseModel,
      updatePageState,
      selectedModelTypes,
      selectedBaseModels,
      models,
      hasMore,
      updatePageCache,
      hasDraft,
    ]
  );

  // 组件挂载和卸载处理
  useEffect(() => {
    isComponentMounted.current = true;

    // 组件挂载时重置用户手动筛选标记，确保新页面能正确应用默认筛选条件
    userManualFilterRef.current = false;

    // 添加消息监听器
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'reload') {
        // 检查是否针对当前页面
        const targetPages = event.data.targetPages;
        if (targetPages && !targetPages.includes(pageName)) {
          // 不是针对当前页面的重载消息，忽略
          return;
        }

        // 重置状态并重新加载数据
        setCurrentPage(1);
        setModels([]);
        setHasMore(true);
        if (containerRef.current) {
          containerRef.current.scrollTop = 0;
        }

        // 清除缓存并重置状态
        updatePageCache(pageName, {
          models: [],
          hasMore: true,
          currentPage: 1,
          scrollPosition: 0,
          keyword,
          sort,
          baseModel,
          selectedModelTypes,
          selectedBaseModels,
        });

        // 同时重置 pageStates 中的状态
        updatePageState(pageName, {
          currentPage: 1,
          scrollPosition: 0,
          keyword,
          sort,
          baseModel,
        });

        // 重新加载数据
        fetchModels(1, selectedModelTypes, selectedBaseModels, sort, keyword);
      }
    };

    window.addEventListener('message', handleMessage);

    // 添加beforeunload事件，确保页面刷新或关闭前保存状态
    const handleBeforeUnload = () => {
      if (containerRef.current) {
        const currentScrollPosition = containerRef.current.scrollTop;
        // 同步更新状态信息
        updatePageState(pageName, {
          currentPage,
          scrollPosition: currentScrollPosition,
          keyword,
          sort,
          baseModel,
        });

        // 同步更新完整缓存
        if (models.length > 0) {
          updatePageCache(pageName, {
            models,
            hasMore,
            currentPage,
            scrollPosition: currentScrollPosition,
            keyword,
            sort,
            baseModel,
          });
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    document.documentElement.style.overflow = 'hidden';
    // 返回清理函数
    return () => {
      // 标记组件为已卸载，阻止任何后续的异步更新
      isComponentMounted.current = false;

      document.documentElement.style.overflowY = 'auto';
      // 移除事件监听器
      window.removeEventListener('beforeunload', handleBeforeUnload);

      // 只在有容器引用时执行
      if (containerRef.current) {
        const currentScrollPosition = containerRef.current.scrollTop;
        // 同步更新状态信息
        updatePageState(pageName, {
          currentPage,
          scrollPosition: currentScrollPosition,
          keyword,
          sort,
          baseModel,
        });

        // 同步更新完整缓存
        if (models.length > 0) {
          // 强制同步方式更新缓存，确保在卸载前完成
          updatePageCache(pageName, {
            models,
            hasMore,
            currentPage,
            scrollPosition: currentScrollPosition,
            keyword,
            sort,
            baseModel,
          });
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchBaseModels = async () => {
    if (baseModelsLoadedRef.current) return;

    const [error, res] = await safeAwait(clientFetch('/special/community/base_model_types'));

    if (error) {
      return;
    }

    setBaseModels(res.data);
    baseModelsLoadedRef.current = true;
  };

  // 生成预加载缓存key
  const generateCacheKey = useCallback(
    (
      page: number,
      modelTypes: string[],
      baseModelsList: string[],
      sort: string,
      keyword: string,
      hasDraft?: string | boolean | null
    ) => {
      return `${page}-${JSON.stringify(modelTypes)}-${JSON.stringify(baseModelsList)}-${sort}-${keyword}-${hasDraft || ''}`;
    },
    []
  );

  // 预加载函数 - 不影响 UI 状态
  const preloadNextPage = useCallback(
    async (
      page: number,
      modelTypesList: string[] = [],
      baseModelsList: string[] = [],
      sort: string = 'Recently',
      keyword: string = '',
      hasDraft?: string | boolean | null
    ) => {
      const nextPage = page + 1;
      const cacheKey = generateCacheKey(
        nextPage,
        modelTypesList,
        baseModelsList,
        sort,
        keyword,
        hasDraft
      );

      // 如果已经在预加载或已有缓存，则不重复请求
      if (preloadingRef.current.has(cacheKey) || preloadCache.current.has(cacheKey)) {
        return;
      }

      // 标记正在预加载
      preloadingRef.current.add(cacheKey);

      try {
        let url = '/x/v1/bizy_models/official';
        if (mode === 'publicity' || mode === 'app') {
          url = `/x/v1/bizy_models/community`;
        } else if (mode === 'my' || mode === 'my_fork') {
          url = `/x/v1/bizy_models/${mode}`;
        }

        const param: any = {
          current: nextPage.toString(),
          page_size: '28',
          keyword: keyword,
          sort: sort,
          model_types: modelTypesList.length > 0 ? modelTypesList : modelTypes,
          base_models: baseModelsList,
        };

        if (hasDraft !== '' && hasDraft !== null) {
          param.has_draft = hasDraft;
        }
        if (mode === 'official') {
          param.mode = mode;
        }

        const res = await clientFetch(url, {
          method: 'get',
          param,
        });

        const preloadedModels = res?.data?.list || [];
        const totalCount = res?.data?.total || 0;

        if (preloadedModels.length > 0) {
          // 将数据存入预加载缓存
          preloadCache.current.set(cacheKey, {
            data: preloadedModels,
            total: totalCount,
            timestamp: Date.now(),
          });
        } else {
          // 如果预加载数据为空，说明已经到达数据的末尾
          // 不存储空数据到缓存，但记录这个页面已经检查过
          preloadCache.current.set(cacheKey, {
            data: [],
            total: totalCount,
            timestamp: Date.now(),
          });
        }
      } catch {
      } finally {
        // 移除预加载标记
        preloadingRef.current.delete(cacheKey);
      }
    },
    [mode, generateCacheKey]
  );

  // 统一状态更新函数
  const updateModelsState = useCallback(
    (
      newModels: Model[],
      page: number,
      hasMoreValue: boolean,
      filterTypes: string[],
      filterBaseModels: string[],
      draftValue: string | boolean | null,
      currentKeyword: string,
      currentSort: string,
      currentBaseModel: string,
      scrollPosition: number
    ) => {
      setModels(newModels);
      setCurrentPage(page);
      setHasMore(hasMoreValue);
      lastLoadedPageRef.current = page;

      // 同步更新缓存
      updatePageCache(pageName, {
        models: newModels,
        hasMore: hasMoreValue,
        currentPage: page,
        keyword: currentKeyword !== undefined ? currentKeyword : keyword,
        sort: currentSort !== undefined ? currentSort : sort,
        baseModel: currentBaseModel !== undefined ? currentBaseModel : baseModel,
        selectedModelTypes: filterTypes,
        selectedBaseModels: filterBaseModels,
        hasDraft: draftValue,
        scrollPosition: scrollPosition !== undefined ? scrollPosition : undefined,
      });
      console.log('restoreScroll1', scrollPosition);
      if (scrollPosition !== undefined && scrollPosition >= 0 && containerRef.current) {
        const restoreScroll = () => {
          if (containerRef.current && isComponentMounted.current) {
            containerRef.current.scrollTop = scrollPosition;
            prevScrollPositionRef.current = scrollPosition;
          }
        };
        console.log('restoreScroll', scrollPosition);
        restoreScroll();
        setTimeout(restoreScroll, 50);
        setTimeout(restoreScroll, 150);
        setTimeout(restoreScroll, 300);
        setTimeout(restoreScroll, 500);
      }
    },
    [pageName, keyword, sort, baseModel, modelTypes, updatePageCache]
  );

  // 获取模型数据
  const fetchModels = useCallback(
    debounce(
      async (
        page = 1,
        newModelTypes: string[] = [],
        baseModels: string[] = [],
        sort: string = 'Recently',
        keyword: string = '',
        hasDraft?: string | boolean | null
      ) => {
        // 如果组件已卸载，不执行任何操作
        if (!isComponentMounted.current) return;

        // 更新记录和状态
        lastLoadedPageRef.current = page;
        loadingRef.current = true;

        // 生成当前请求的缓存key
        const currentCacheKey = generateCacheKey(
          page,
          newModelTypes,
          baseModels,
          sort,
          keyword,
          hasDraft
        );

        // 检查预加载缓存
        const cachedData = preloadCache.current.get(currentCacheKey);
        if (cachedData && page > 1) {
          // 使用缓存数据
          const newModels = cachedData.data;
          const totalCount = cachedData.total;

          // 如果缓存的数据为空，说明已经到达末尾
          if (!newModels || newModels.length === 0) {
            setHasMore(false);
            preloadCache.current.delete(currentCacheKey);
            setLoading(false);
            setPageLoading(false);
            loadingRef.current = false;
            return;
          }

          // 使用函数式更新，安全地获取最新值，避免依赖 models
          setModels(prevModels => {
            // 合并数据时去重，避免重复的model.id
            const existingIds = new Set(prevModels.map((m: any) => m.id));
            const uniqueNewModels = newModels.filter((m: any) => !existingIds.has(m.id));
            const combinedModels = [...prevModels, ...uniqueNewModels];

            // 检查是否还有更多数据
            const newHasMore = combinedModels.length < totalCount;

            // 立即更新hasMore状态，防止过多请求
            setHasMore(newHasMore);

            // 移除已使用的缓存
            preloadCache.current.delete(currentCacheKey);

            // 只有在确实还有更多数据时才预加载下一页
            if (newHasMore) {
              setTimeout(() => {
                preloadNextPage(page, newModelTypes, baseModels, sort, keyword, hasDraft);
              }, 100);
            } else {
            }

            return combinedModels;
          });

          // 重置加载状态
          setLoading(false);
          setPageLoading(false);
          loadingRef.current = false;
          return;
        }

        // 设置加载状态
        if (page === 1) {
          setLoading(true);
        } else {
          setPageLoading(true);
        }

        // 捕获当前的筛选值，避免闭包问题
        const currentKeyword = keyword;
        const currentSort = sort;
        const currentBaseModel = baseModel;

        const api = () => {
          let url = '/x/v1/bizy_models/official';
          if (mode === 'publicity' || mode === 'app') {
            url = `/x/v1/bizy_models/community`;
          } else if (mode === 'my' || mode === 'my_fork') {
            url = `/x/v1/bizy_models/${mode}`;
          }
          const param: any = {
            current: page.toString(),
            page_size: '28',
            keyword: currentKeyword,
            sort: currentSort,
            model_types: newModelTypes.length > 0 ? newModelTypes : modelTypes,
            base_models: baseModels,
          };
          if (hasDraft !== '' && hasDraft !== null) {
            param.has_draft = hasDraft;
          }
          if (mode === 'official') {
            param.mode = mode;
          }
          return clientFetch(url, {
            method: 'get',
            param,
          });
        };

        // 发起API请求
        const [error, res] = await safeAwait(api());

        // 重置加载状态的函数
        const resetLoadingState = () => {
          if (isComponentMounted.current) {
            setLoading(false);
            setPageLoading(false);
          }
          loadingRef.current = false;
        };

        // 处理错误情况
        if (error) {
          handleApiError(error, isComponentMounted.current, setError);
          resetLoadingState();
          return;
        }

        // 如果组件已卸载，不处理响应
        if (!isComponentMounted.current) {
          resetLoadingState();
          return;
        }

        // 处理API响应
        const newModels = res?.data?.list || [];
        const totalCount = res?.data?.total || 0;

        // 如果没有数据，更新状态并返回
        if (!newModels || newModels.length === 0) {
          // 如果是第一页且没有数据，清空列表
          if (page === 1) {
            setModels([]);
          }
          // 设置hasMore为false，防止继续请求
          setHasMore(false);
          resetLoadingState();
          return;
        }

        // 声明 totalLoaded 在函数作用域内
        let totalLoaded = 0;

        // 使用批量更新减少渲染次数
        try {
          // 更新模型数据
          if (page === 1) {
            totalLoaded = newModels.length;
            const newHasMore = totalLoaded < totalCount;

            // 使用统一的状态更新函数即时更新所有状态
            updateModelsState(
              newModels,
              page,
              newHasMore,
              newModelTypes.length > 0 ? newModelTypes : [],
              baseModels,
              hasDraft !== undefined ? hasDraft : '',
              currentKeyword,
              currentSort,
              currentBaseModel,
              0
            );
          } else {
            // 使用函数式更新，安全地获取最新值，避免依赖 models
            setModels(prevModels => {
              // 合并数据时去重，避免重复的model.id
              const existingIds = new Set(prevModels.map((m: any) => m.id));
              const uniqueNewModels = newModels.filter((m: any) => !existingIds.has(m.id));
              const combinedModels = [...prevModels, ...uniqueNewModels];
              totalLoaded = combinedModels.length;

              setTimeout(() => {
                if (isComponentMounted.current) {
                  updatePageCache(pageName, {
                    models: combinedModels,
                    hasMore: combinedModels.length < totalCount,
                    currentPage: page,
                    keyword: currentKeyword,
                    sort: currentSort,
                    baseModel: currentBaseModel,
                    selectedModelTypes: newModelTypes.length > 0 ? newModelTypes : [],
                    selectedBaseModels: baseModels,
                    hasDraft: hasDraft,
                  });
                }
              }, 0);

              return combinedModels;
            });
          }

          const newHasMore = totalLoaded < totalCount;
          setHasMore(newHasMore);

          // 触发预加载：当加载成功且还有更多数据时，预加载下一页
          if (newHasMore && page >= 1) {
            setTimeout(() => {
              preloadNextPage(page, newModelTypes, baseModels, sort, keyword, hasDraft);
            }, 500); // 稍微延迟，避免影响当前页面渲染
          }
        } catch {
        } finally {
          // 重置加载状态
          resetLoadingState();
        }
      },
      300
    ),
    [mode, modelTypes, pageName]
  );

  // 初始加载数据
  useEffect(() => {
    // 先标记初始加载已执行，防止后续多次触发
    if (initialLoadRef.current) return;
    initialLoadRef.current = true;

    // 加载基础模型
    fetchBaseModels();

    // 处理初始加载
    const initializeModelList = async () => {
      // 检查是否有缓存数据
      if (cachedData && cachedData.models && cachedData.models.length > 0) {
        // 检查缓存数据的筛选条件是否与当前实际的筛选条件匹配
        let cachedSelectedModelTypes =
          cachedData.selectedModelTypes !== undefined ? cachedData.selectedModelTypes : [];
        const cachedSelectedBaseModels =
          cachedData.selectedBaseModels !== undefined ? cachedData.selectedBaseModels : [];

        if (
          Array.isArray(cachedSelectedModelTypes) &&
          cachedSelectedModelTypes.length === modelTypes.length &&
          JSON.stringify(cachedSelectedModelTypes.sort()) ===
            JSON.stringify([...modelTypes].sort()) &&
          defaultSelectedModelTypes.length === 0
        ) {
          cachedSelectedModelTypes = [];
        }

        const cacheFilterMatch =
          JSON.stringify(cachedSelectedModelTypes) === JSON.stringify(selectedModelTypes) &&
          JSON.stringify(cachedSelectedBaseModels) === JSON.stringify(selectedBaseModels) &&
          (cachedData.hasDraft === undefined || cachedData.hasDraft === hasDraft);

        if (cacheFilterMatch) {
          updateModelsState(
            cachedData.models,
            cachedData.currentPage || 1,
            cachedData.hasMore !== undefined ? cachedData.hasMore : true,
            cachedSelectedModelTypes,
            cachedSelectedBaseModels,
            cachedData.hasDraft,
            cachedData.keyword,
            cachedData.sort,
            cachedData.baseModel,
            cachedData.scrollPosition
          );
          if (cachedSelectedModelTypes.length === 0 && selectedModelTypes.length > 0) {
            setSelectedModelTypes([]);
          }
          return;
        } else {
          setModels([]);
          setHasMore(true);
          setCurrentPage(1);
        }
      }

      // 无缓存或缓存不匹配，恢复保存的页码和滚动位置
      const savedState = pageState[pageName];
      if (savedState) {
        // 添加缓存有效性检查：如果没有缓存但有保存的状态，说明缓存被清理了
        const hasCachedData = cachedData && cachedData.models && cachedData.models.length > 0;
        if (!hasCachedData && savedState.currentPage > 1) {
          // 缓存被清理但状态仍在，说明数据可能已经过期，强制从第1页开始
          setCurrentPage(1);
          lastLoadedPageRef.current = 1;
          // 重置状态
          updatePageState(pageName, {
            currentPage: 1,
            scrollPosition: 0,
            keyword,
            sort,
            baseModel,
          });
        } else {
          // 使用函数式更新，确保获取最新状态
          const newPage = savedState.currentPage || 1;
          setCurrentPage(newPage);
          lastLoadedPageRef.current = newPage;

          // 异步恢复滚动位置
          if (savedState.scrollPosition && containerRef.current) {
            const scrollPosition = savedState.scrollPosition;
            const restoreScroll = () => {
              if (containerRef.current && isComponentMounted.current) {
                containerRef.current.scrollTop = scrollPosition;
                prevScrollPositionRef.current = scrollPosition;
              }
            };

            // 多次尝试设置滚动位置以确保成功
            restoreScroll(); // 立即尝试
            setTimeout(restoreScroll, 50);
            setTimeout(restoreScroll, 150);
            setTimeout(restoreScroll, 300);
            setTimeout(restoreScroll, 500);
          }
        }
      }

      // 使用本地变量而不是状态来读取页码，避免重复触发
      const pageToLoad = savedState?.currentPage || 1;

      // 延迟加载数据，确保不在渲染周期内
      setTimeout(() => {
        if (isComponentMounted.current) {
          // 使用当前的筛选条件（如果defaultSelectedModelTypes已经更新了selectedModelTypes）
          // 或者使用默认的筛选条件
          const currentSelectedTypes =
            selectedModelTypes.length > 0 ? selectedModelTypes : defaultSelectedModelTypes;
          const currentSelectedBaseModels =
            selectedBaseModels.length > 0 ? selectedBaseModels : defaultSelectedBaseModels;
          fetchModels(pageToLoad, currentSelectedTypes, currentSelectedBaseModels, sort, keyword);
        }
      }, 100);
    };

    // 执行初始化
    initializeModelList();

    // 获取字典数据
    getDictData();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 监听页面名称变化，重置用户手动筛选标记
  useEffect(() => {
    userManualFilterRef.current = false;
  }, [pageName]);

  // 监听defaultSelectedModelTypes和defaultSelectedBaseModels的变化
  useEffect(() => {
    // 只在组件初始加载时或者默认值真正变化时才更新
    // 避免用户手动筛选时触发重新加载
    if (!initialLoadRef.current) return;

    // 如果用户已经手动修改了筛选条件，不自动应用默认值
    if (userManualFilterRef.current) {
      return;
    }

    // 检查是否需要更新筛选条件
    let shouldUpdate = false;
    let needsDataRefresh = false;

    // 检查是否需要更新selectedModelTypes
    if (
      defaultSelectedModelTypes.length > 0 &&
      JSON.stringify(selectedModelTypes) !== JSON.stringify(defaultSelectedModelTypes)
    ) {
      // 只有在没有缓存数据，或者缓存数据中的筛选条件与新的默认值不同时才更新
      if (
        !cachedData ||
        JSON.stringify(cachedData.selectedModelTypes || []) !==
          JSON.stringify(defaultSelectedModelTypes)
      ) {
        setSelectedModelTypes(defaultSelectedModelTypes);
        shouldUpdate = true;
        needsDataRefresh = true;
      }
    }

    // 检查是否需要更新selectedBaseModels
    if (
      defaultSelectedBaseModels.length > 0 &&
      JSON.stringify(selectedBaseModels) !== JSON.stringify(defaultSelectedBaseModels)
    ) {
      // 只有在没有缓存数据，或者缓存数据中的筛选条件与新的默认值不同时才更新
      if (
        !cachedData ||
        JSON.stringify(cachedData.selectedBaseModels || []) !==
          JSON.stringify(defaultSelectedBaseModels)
      ) {
        setSelectedBaseModels(defaultSelectedBaseModels);
        shouldUpdate = true;
        needsDataRefresh = true;
      }
    }

    // 如果筛选条件更新了，重新加载数据
    if (shouldUpdate && needsDataRefresh) {
      setCurrentPage(1);
      setModels([]);
      setHasMore(true);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }

      // 清除旧的缓存数据，确保使用新的筛选条件
      updatePageCache(pageName, {
        models: [],
        hasMore: true,
        currentPage: 1,
        scrollPosition: 0,
        keyword,
        sort,
        baseModel,
        selectedModelTypes: defaultSelectedModelTypes,
        selectedBaseModels: defaultSelectedBaseModels,
      });

      // 使用最新的筛选条件重新加载数据
      setTimeout(() => {
        fetchModels(1, defaultSelectedModelTypes, defaultSelectedBaseModels, sort, keyword);
      }, 100);
    }
  }, [defaultSelectedModelTypes, defaultSelectedBaseModels, cachedData]);

  // 获取字典数据
  const getDictData = async () => {
    await fetchDictData();
  };

  const tagname = (tagId: string) => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    if (tag && tag.position) {
      return '';
    }
    return tag?.label || tagId;
  };

  const handleModelClick = (modelId: string) => {
    // 保存当前状态，然后跳转
    if (containerRef.current) {
      const currentScrollPosition = containerRef.current.scrollTop;

      // 强制同步更新状态和缓存，确保在跳转前完成
      updatePageState(pageName, {
        currentPage,
        scrollPosition: currentScrollPosition,
        keyword,
        sort,
        baseModel,
      });

      // 同步更新完整缓存
      if (models.length > 0) {
        updatePageCache(pageName, {
          models,
          hasMore,
          currentPage,
          scrollPosition: currentScrollPosition,
          keyword,
          sort,
          baseModel,
        });
      }
    }

    // 查找对应的模型数据
    const modelData = models.find(m => m.id === modelId);

    // 确定模型类型路由参数
    let modelType = 'models';
    switch (pageName) {
      case 'models':
        modelType = 'models';
        break;
      case 'official':
        modelType = 'official';
        break;
      case 'publicity':
        modelType = 'publicity';
        break;
      case 'my':
        modelType = 'my';
        break;
      default:
        // 如果页面名称与上述不匹配，尝试从mode获取
        if (mode === 'official') modelType = 'official';
        else if (mode === 'publicity') modelType = 'publicity';
        else if (mode === 'my') modelType = 'my';
        break;
    }

    // 延迟一点再跳转，确保状态已保存
    setTimeout(() => {
      if (onModelClick) {
        onModelClick(modelId, modelData);
      } else {
        // router.push(`/community/models/${modelType}/${modelId}`);
        window.open(`/community/models/${modelType}/${modelId}`, '_blank');
      }
    }, 50);
  };

  const handleModelTypeClick = (modelType: string) => {
    let newSelectedTypes: string[];

    if (selectedModelTypes.includes(modelType)) {
      // 如果已选中，则移除
      newSelectedTypes = selectedModelTypes.filter(type => type !== modelType);
    } else {
      // 如果未选中，则添加
      newSelectedTypes = [...selectedModelTypes, modelType];
    }

    setSelectedModelTypes(newSelectedTypes);

    // 标记用户手动修改了筛选条件
    userManualFilterRef.current = true;

    // 清空预加载缓存（筛选条件变化）
    preloadCache.current.clear();
    preloadingRef.current.clear();

    // 如果当前不是第一页，重置页码并清空数据
    if (currentPage !== 1) {
      setCurrentPage(1);
      setModels([]);
      setHasMore(true);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }

    // 只发送一次请求，页码始终为1
    fetchModels(1, newSelectedTypes, selectedBaseModels, sort, keyword, hasDraft);
  };

  const handleBaseModelChange = useCallback(
    (value: string) => {
      let newSelectedBaseModels: string[];

      if (selectedBaseModels.includes(value)) {
        // 如果已选中，则移除
        newSelectedBaseModels = selectedBaseModels.filter(model => model !== value);
      } else {
        // 如果未选中，则添加
        newSelectedBaseModels = [...selectedBaseModels, value];
      }

      setSelectedBaseModels(newSelectedBaseModels);

      // 标记用户手动修改了筛选条件
      userManualFilterRef.current = true;

      // 清空预加载缓存（筛选条件变化）
      preloadCache.current.clear();
      preloadingRef.current.clear();

      // 如果当前不是第一页，重置页码并清空数据
      if (currentPage !== 1) {
        setCurrentPage(1);
        setModels([]);
        setHasMore(true);
        if (containerRef.current) {
          containerRef.current.scrollTop = 0;
        }
      }

      // 只发送一次请求，页码始终为1
      fetchModels(1, selectedModelTypes, newSelectedBaseModels, sort, keyword, hasDraft);
    },
    [selectedModelTypes, selectedBaseModels, hasDraft, currentPage, sort, keyword]
  );
  const handleHasDraftChange = useCallback(
    (value: string | boolean) => {
      if (hasDraft === value) {
        // 如果当前按钮已经被选中，则取消选中（置为空字符串）
        setHasDraft('');
        // 清空选择状态 - 由父组件处理
        fetchModels(1, selectedModelTypes, selectedBaseModels, sort, keyword);
      } else {
        // 否则选中该按钮
        setHasDraft(value);
        // 清空选择状态 - 由父组件处理
        fetchModels(1, selectedModelTypes, selectedBaseModels, sort, keyword, value);
      }
    },
    [selectedBaseModels, hasDraft, selectedModelTypes, sort, keyword]
  );

  // 处理单个模型的选择
  const handleModelSelect = useCallback(
    (model: any, checked: boolean) => {
      if (!isComponentMounted.current) return;

      // 传递 model.id 而不是 model.versions[0].id
      const modelId = model.id;
      onModelSelect?.(modelId, checked);
    },
    [onModelSelect]
  );

  // 同步全选状态 - 现在由父组件处理
  useEffect(() => {
    if (models.length > 0 && selectedModels && onSelectAll) {
      const allSelected = models.every(model => selectedModels.has(model.id));
      if (allSelected !== isSelectAll) {
        onSelectAll(allSelected);
      }
    }
  }, [selectedModels, models, isSelectAll, onSelectAll]);

  // 处理全选逻辑
  useEffect(() => {
    if (isSelectAll && models.length > 0 && onSelectAllModels) {
      const modelIds = models.map(model => model.id);
      onSelectAllModels(modelIds);
    }
  }, [isSelectAll, models, onSelectAllModels]);

  // 当模型数据变化时通知父组件
  useEffect(() => {
    if (onModelsDataChange && models.length > 0) {
      onModelsDataChange(models);
    }
  }, [models, onModelsDataChange]);

  // 修改搜索框的onChange
  const handleKeywordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newKeyword = e.target.value;
      setKeyword(newKeyword);

      // 清空预加载缓存（搜索条件变化）
      preloadCache.current.clear();
      preloadingRef.current.clear();

      // 使用新的值直接更新状态和发送请求
      setCurrentPage(1);
      // setModels([]);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
      // setHasMore(true); // This is now passed as a prop
      // 清空选择状态 - 由父组件处理
      updatePageState(pageName, {
        currentPage: 1,
        keyword: newKeyword,
        sort,
        baseModel,
      });
      fetchModels(1, selectedModelTypes, selectedBaseModels, sort, newKeyword);
    },
    [pageName, sort, baseModel, selectedModelTypes, selectedBaseModels]
  );

  // 修改排序的onChange
  const handleSortChange = useCallback(
    (newSort: string) => {
      setSort(newSort);

      // 清空预加载缓存（排序条件变化）
      preloadCache.current.clear();
      preloadingRef.current.clear();

      // 使用新的值直接更新状态和发送请求
      setCurrentPage(1);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
      // 清空选择状态 - 由父组件处理
      updatePageState(pageName, {
        currentPage: 1,
        keyword,
        sort: newSort,
        baseModel,
      });
      fetchModels(1, selectedModelTypes, selectedBaseModels, newSort, keyword);
    },
    [pageName, keyword, baseModel, selectedModelTypes, selectedBaseModels]
  );

  useEffect(() => {
    // if(!(loading && models.length === 0 && !layoutReady)) {
    // setTimeout(() => {
    //     setShouldShowLoading(loading && models.length === 0 && !layoutReady);
    // }, 2000)
    // }
  }, [layoutReady, loading, models.length]);

  if (error) {
    return <div className="p-4 text-red-500">{error}</div>;
  }

  return (
    <div
      className={`py-4 box-border flex flex-col relative ${!useWindowScroll ? 'overflow-hidden h-[calc(100vh-70px)]' : 'h-auto'}`}
    >
      <div className="mb-2 space-y-4">
        <div className="flex flex-wrap items-center gap-4 pr-6 w-full box-border">
          <div className="flex items-center flex-1">
            <h3 className="font-bold text-xl pr-6">{title}</h3>
            <div className={`relative flex-1 ${showBatch ? 'opacity-50 pointer-events-none' : ''}`}>
              <Input
                type="text"
                placeholder={searchPlaceholder}
                className="pl-8 pr-4 py-2 bg-slate-900 text-white rounded-full w-[70%] min-w-[300px] border-slate-700"
                value={keyword}
                onChange={handleKeywordChange}
                disabled={showBatch}
              />
              <Image
                className="absolute left-3 top-1/2 -translate-y-1/2"
                src={iconamoonSearchLight}
                alt="search"
                width={20}
                height={20}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* 批量操作UI已移至父组件 */}
            {/* <Button className='px-4 py-2 bg-[#6D28D9] text-white rounded hover:bg-[#6D28D9]/80'>{uploadButtonText}</Button> */}
            <div
              className={`bg-slate-900 py-[2px] rounded ${showBatch ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <Select value={sort} onValueChange={e => handleSortChange(e)} disabled={showBatch}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="排序" />
                </SelectTrigger>
                <SelectContent className="bg-slate-950 border border-slate-600">
                  {(pageName === 'official' || pageName === 'workflows') && (
                    <SelectItem className="focus:bg-slate-700" value="Auto">
                      推荐
                    </SelectItem>
                  )}
                  <SelectItem className="focus:bg-slate-700" value="Recently">
                    最近
                  </SelectItem>
                  {pageName !== 'official' && pageName !== 'workflows' && (
                    <SelectItem className="focus:bg-slate-700" value="Most Used">
                      最多使用
                    </SelectItem>
                  )}
                  <SelectItem className="focus:bg-slate-700" value="Most Forked">
                    最多收藏
                  </SelectItem>
                  {(pageName === 'official' || pageName === 'workflows') && (
                    <SelectItem className="focus:bg-slate-700" value="Most Downloaded">
                      最多下载
                    </SelectItem>
                  )}
                  <SelectItem className="focus:bg-slate-700" value="Most Liked">
                    最多点赞
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div
              className={`bg-slate-900 rounded box-border border border-slate-800 ${showBatch ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    className="h-9 text-sm bg-slate-900 hover:bg-slate-900 text-slate-100 relative"
                    disabled={showBatch}
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    筛选
                    {(() => {
                      const modelTypeCount = getSelectedCount(selectedModelTypes, false);
                      const baseModelCount = getSelectedCount(selectedBaseModels, false);
                      const hasDraftCount = getSelectedCount(hasDraft, true);
                      const shouldReduce =
                        selectedModelTypes.includes('Application') ||
                        selectedModelTypes.includes('Workflow');
                      const totalCount =
                        modelTypeCount + baseModelCount + hasDraftCount - (shouldReduce ? 1 : 0);
                      return totalCount > 0 ? (
                        <span className="absolute right-[-8px] top-[-8px] flex items-center justify-center w-[16px] h-[16px] px-1 bg-[#6d28d9] text-[#F9FAFB] text-xs font-medium rounded-full">
                          {totalCount}
                        </span>
                      ) : null;
                    })()}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[17.5rem] z-10 text-xs rounded-2xl">
                  {(pageName === 'models' || pageName === 'my' || pageName === 'my_fork') && (
                    <FilterOptionsGroup
                      title="模型类型"
                      options={modelTypes.map(type => ({ value: type, label: type }))}
                      selectedValues={selectedModelTypes}
                      singleSelect={false}
                      showSearch={false}
                      onOptionClick={handleModelTypeClick}
                    />
                  )}
                  <FilterOptionsGroup
                    title="基础模型"
                    options={baseModels.map(model => ({ value: model.value, label: model.label }))}
                    selectedValues={selectedBaseModels}
                    singleSelect={false}
                    showSearch={true}
                    onOptionClick={handleBaseModelChange}
                  />
                  {pageName === 'workflows' && (
                    <FilterOptionsGroup
                      title="可在线运行"
                      options={[
                        { value: 'true', label: '已验证' },
                        { value: 'false', label: '未验证' },
                      ]}
                      selectedValues={
                        hasDraft === true ? 'true' : hasDraft === false ? 'false' : ''
                      }
                      singleSelect={true}
                      onOptionClick={value => handleHasDraftChange(value === 'true')}
                    />
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`pr-4 overflow-x-hidden scrollbar-custom ${useWindowScroll ? 'overflow-visible w-full' : 'flex-1 overflow-y-auto'}`}
        onScroll={
          !useWindowScroll
            ? e => {
                // 虚拟列表滚动处理
                virtualListState.handleScroll(e);

                // 无限滚动检测
                const target = e.currentTarget;

                const isNearBottom =
                  target.scrollTop + target.clientHeight >=
                  target.scrollHeight - ((gridConfig.itemHeight || 400) + 16) * 2 - 100; // 提前检测两行
                // console.log(
                //   'scroll',
                //   target.scrollTop,
                //   target.clientHeight,
                //   target.scrollHeight,
                //   gridConfig.itemHeight * 2,
                //   isNearBottom
                // );
                // console.log('vc', virtualListState);
                if (
                  isNearBottom &&
                  !loadingRef.current &&
                  !loading &&
                  !pageLoading &&
                  hasMore &&
                  isComponentMounted.current &&
                  models.length > 0 &&
                  // 额外检查：确保不会超过最大页数
                  lastLoadedPageRef.current === currentPage
                ) {
                  const nextPage = currentPage + 1;
                  // console.log(nextPage, '----------------------------------------------');
                  // 防止重复请求
                  if (lastLoadedPageRef.current === currentPage) {
                    loadingRef.current = true;
                    setCurrentPage(nextPage);
                    updatePageState(pageName, {
                      currentPage: nextPage,
                      scrollPosition: target.scrollTop,
                    });
                    lastLoadedPageRef.current = nextPage;
                    fetchModels(nextPage, selectedModelTypes, selectedBaseModels, sort, keyword);
                  } else {
                  }
                }

                // 保存滚动位置
                debouncedSaveStateToCache();
              }
            : undefined
        }
      >
        {models.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center h-full">
            <p className="text-gray-400 mb-4"></p>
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

                  // 如果是虚拟化，需要调整index
                  const actualIndex = virtualListState.isVirtualized
                    ? virtualListState.startIndex + index
                    : index;

                  return (
                    <ModelItem
                      key={`${model.id}-${actualIndex}`}
                      model={model}
                      gridConfig={gridConfig}
                      selectedModels={selectedModels}
                      showBatch={showBatch}
                      onModelSelect={handleModelSelect}
                      onModelClick={handleModelClick}
                      tagname={tagname}
                      root={containerRef}
                    />
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* 将"没有更多数据了"提示放在滚动容器外部，但在主容器内部 */}
        {!hasMore && models.length > 0 && <NoMoreData />}

        {/* {loading && <div className="text-center py-4 text-gray-400">加载中...</div>} */}
      </div>
    </div>
  );
}
