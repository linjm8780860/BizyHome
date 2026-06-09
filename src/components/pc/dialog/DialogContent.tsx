'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type {
  BaseWidgetSelectConfig,
  ListItem,
  ContentConfig,
  TabConfig,
  FilterConfig,
} from './configs/BaseConfig';
import DialogTabs from './DialogTabs';
import DialogFilterBar from './DialogFilterBar';
import DialogGrid from './DialogGrid';
import DetailDialog from './DetailDialog';
import {
  useDialogState,
  generateCacheKey,
  parseCacheKey,
  useDialogStore,
} from '@/store/useDialogStore';

interface DialogContentProps {
  config: BaseWidgetSelectConfig;
  dialogConfig: Record<string, any>;
  currentContentId: string;
  onSelect: (result: any) => void;
  onClose: () => void;
}

export default function DialogContent({
  config,
  dialogConfig,
  currentContentId,
  onSelect,
  onClose,
}: DialogContentProps) {
  const allContents = useMemo(() => config.getAllContents(), [config]);
  const [currentTab, setCurrentTab] = useState<string>('');
  const {
    currentContext,
    getTabCache,
    getSelectedContentTab,
    getSelectedFilterTab,
    getFilterTabByContentTab,
    updateTabCache,
    updateContentSelection,
    setCurrentContext,
    clearCacheByKey,
  } = useDialogState();

  const [models, setModels] = useState<ListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [filterDataLoaded, setFilterDataLoaded] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ListItem | null>(null);
  const isComponentMounted = useRef(true);
  const filterChange = useRef<boolean>(false);
  const configRef = useRef<BaseWidgetSelectConfig>(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const currentContentIdRef = useRef<string>(currentContentId);
  useEffect(() => {
    currentContentIdRef.current = currentContentId;
  }, [currentContentId]);

  /** 生成 cache key: contentId/contentTab/filterTab */
  const getCacheKey = useCallback((contentId: string, contentTab: string, filterTab: string) => {
    return generateCacheKey(contentId, contentTab, filterTab);
  }, []);
  const fetchData = useCallback(
    async (tab: string, page: number, currentFilters: Record<string, any>, filterTab: string) => {
      if (!isComponentMounted.current || !currentContentIdRef.current) return;

      const requestContentId = currentContentIdRef.current;
      const expectedCacheKey = getCacheKey(requestContentId, tab, filterTab);

      setLoading(true);
      try {
        const result = await configRef.current.fetchList(tab, page, currentFilters);

        const latestContext = useDialogStore.getState().currentContext;
        if (!isComponentMounted.current || !latestContext) {
          return;
        }

        if (
          latestContext.contentId !== requestContentId ||
          latestContext.cacheKey !== expectedCacheKey
        ) {
          return;
        }

        const cacheKey = expectedCacheKey;

        if (page === 1) {
          setModels(result.items);
        } else {
          setModels(prev => [...prev, ...result.items]);
        }

        setHasMore(result.hasMore);
        setCurrentPage(page);

        const existingCache = getTabCache(cacheKey);
        const newItems =
          page === 1 ? result.items : [...(existingCache?.items || []), ...result.items];

        updateTabCache(cacheKey, {
          items: newItems,
          hasMore: result.hasMore,
          currentPage: page,
          scrollPosition: page === 1 ? 0 : existingCache?.scrollPosition || 0,
          filters: currentFilters,
        });
        if (page === 1) {
          filterChange.current = !filterChange.current;
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        if (isComponentMounted.current) {
          setLoading(false);
        }
      }
    },
    [getCacheKey, updateTabCache, getTabCache]
  );

  /** 根据 contentId, contentTab, filterTab 获取对应的 FilterConfig[] */
  const getFiltersConfig = useCallback(
    (content: ContentConfig, contentTab: string, filterTab: string): FilterConfig[] => {
      if (!content?.filterConfigs) {
        return [];
      }

      const contentTabConfigs = content.filterConfigs[contentTab];
      if (!contentTabConfigs) {
        return [];
      }
      const filterConfigs = contentTabConfigs[filterTab];
      return filterConfigs || [];
    },
    []
  );

  /** 初始化 filters */
  const initializeFilters = useCallback((filtersConfig: FilterConfig[], filterTab?: string) => {
    const initialFilters: Record<string, any> = {};
    // 先设置所有非 tabs filter 的默认值（直接从配置的 value 字段读取）
    filtersConfig.forEach(filter => {
      if (filter.type !== 'tabs') {
        // 直接使用 filter.value 作为默认值，如果 value 为 undefined 则不设置
        if (filter.value !== undefined) {
          initialFilters[filter.key] = filter.value;
        }
      }
    });

    // 最后处理 tabs filter，覆盖默认值
    filtersConfig.forEach(filter => {
      if (filter.type === 'tabs') {
        const tabsList = filter.tabs || [];
        if (tabsList.length > 0) {
          const selectedTabId = filterTab || filter.defaultValue || tabsList[0]?.id;
          if (selectedTabId) {
            initialFilters[filter.key] = selectedTabId;
            const selectedTab = tabsList.find((tab: any) => tab.id === selectedTabId);
            // TabFilterItem.value 中的值会覆盖对应 filter 的默认值
            if (selectedTab?.value) {
              Object.assign(initialFilters, selectedTab.value);
            }
          }
        }
      }
    });

    return initialFilters;
  }, []);

  /** 获取指定 contentTab 对应的 filterTab，优先从缓存获取，否则使用配置默认值 */
  const getFilterTabForContentTab = useCallback(
    (content: ContentConfig, contentId: string, contentTab: string): string => {
      if (!content || !contentTab) return '';

      // 优先从缓存中获取该 contentTab 对应的 filterTab（通过 contentId 和 contentTab 查询）
      const cachedFilterTab = getFilterTabByContentTab(contentId, contentTab);
      if (cachedFilterTab) {
        return cachedFilterTab;
      }

      // 如果没有缓存，使用配置中的默认值
      const contentTabConfigs = content.filterConfigs?.[contentTab];
      if (contentTabConfigs) {
        const firstFilterTab = Object.keys(contentTabConfigs)[0];
        if (firstFilterTab) {
          const filterConfigs = contentTabConfigs[firstFilterTab];
          const tabsFilter = filterConfigs?.find(f => f.type === 'tabs');
          return tabsFilter?.defaultValue || tabsFilter?.tabs?.[0]?.id || firstFilterTab;
        }
      }
      return '';
    },
    [getFilterTabByContentTab]
  );

  /** 计算 cacheKey，优先使用缓存，否则使用默认值 */
  const computeCacheKey = useCallback(
    (
      content: ContentConfig,
      contentId: string
    ): { cacheKey: string; contentTab: string; filterTab: string } | null => {
      if (!content) return null;

      // 先通过 contentId 获取选中的 contentTab
      const selectedContentTab = getSelectedContentTab(contentId);
      let contentTab: string;
      let filterTab: string;

      if (selectedContentTab) {
        // 如果存在选中的 contentTab，再通过 contentId 获取对应的 filterTab
        contentTab = selectedContentTab;
        filterTab = getSelectedFilterTab(contentId) || '';
      } else {
        contentTab =
          content.tabs.find((tab: TabConfig) => tab.active)?.id || content.tabs[0]?.id || '';
        if (!contentTab) return null;

        // 从 filterConfigs 中获取第一个 filterTab 作为默认值
        const contentTabConfigs = content.filterConfigs[contentTab];
        if (contentTabConfigs) {
          const firstFilterTab = Object.keys(contentTabConfigs)[0];
          if (firstFilterTab) {
            const filterConfigs = contentTabConfigs[firstFilterTab];
            const tabsFilter = filterConfigs?.find(f => f.type === 'tabs');
            filterTab = tabsFilter?.defaultValue || tabsFilter?.tabs?.[0]?.id || firstFilterTab;
          } else {
            filterTab = '';
          }
        } else {
          filterTab = '';
        }
      }

      const cacheKey = getCacheKey(contentId, contentTab, filterTab);
      return { cacheKey, contentTab, filterTab };
    },
    [getCacheKey, getSelectedContentTab, getSelectedFilterTab]
  );

  /** 根据 cacheKey 恢复缓存状态和数据 */
  const restoreCacheByKey = useCallback(
    (
      cacheKey: string,
      contentId: string,
      contentTab: string,
      filterTab: string,
      content: ContentConfig
    ) => {
      const latestContext = useDialogStore.getState().currentContext;
      if (
        !latestContext ||
        latestContext.contentId !== contentId ||
        latestContext.cacheKey !== cacheKey
      ) {
        return false;
      }

      const tabData = getTabCache(cacheKey);

      // 从 filterConfigs 中获取对应的 FilterConfig[]
      const filterConfigs = getFiltersConfig(content, contentTab, filterTab);
      let filters = initializeFilters(filterConfigs, filterTab);
      if (tabData?.filters) {
        filters = tabData.filters;
      }

      // 再次检查 currentContext 是否仍然匹配（双重检查）
      const latestContext2 = useDialogStore.getState().currentContext;
      if (
        !latestContext2 ||
        latestContext2.contentId !== contentId ||
        latestContext2.cacheKey !== cacheKey
      ) {
        return false;
      }

      setCurrentTab(contentTab);
      setFilters(filters);

      if (tabData?.items && tabData.items.length > 0) {
        setModels(tabData.items);
        setHasMore(tabData.hasMore ?? true);
        setCurrentPage(tabData.currentPage || 1);
        return true;
      } else {
        setModels([]);
        setHasMore(true);
        setCurrentPage(1);
        return false;
      }
    },
    [
      getTabCache,
      getFiltersConfig,
      initializeFilters,
      setCurrentTab,
      setFilters,
      setModels,
      setHasMore,
      setCurrentPage,
    ]
  );

  /** 组件初始化 */
  useEffect(() => {
    isComponentMounted.current = true;
    // 立即清除旧的 currentContext，确保新组件使用新的 context
    setCurrentContext(null);

    const init = async () => {
      try {
        await config.initialize(dialogConfig);
        setFilterDataLoaded(true);
      } catch (error) {
        console.error('Failed to initialize:', error);
      }
    };
    init();

    return () => {
      isComponentMounted.current = false;
      // 组件卸载时清除 store 中的 currentContext，防止旧请求更新新组件
      setCurrentContext(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** currentContentId 变化时更新 cacheKey（统一在这里设置 currentContext） */
  useEffect(() => {
    if (!currentContentId || !filterDataLoaded) return;

    const content = config.getContentById(currentContentId);
    if (!content) return;

    const cacheKeyInfo = computeCacheKey(content, currentContentId);
    if (cacheKeyInfo) {
      setCurrentContext({ cacheKey: cacheKeyInfo.cacheKey, contentId: currentContentId });
      updateContentSelection(currentContentId, cacheKeyInfo.contentTab, cacheKeyInfo.filterTab);
    }
  }, [
    currentContentId,
    filterDataLoaded,
    config,
    computeCacheKey,
    setCurrentContext,
    updateContentSelection,
  ]);
  /** cacheKey 变化时恢复缓存或获取数据 */
  useEffect(() => {
    if (!currentContext?.cacheKey || !filterDataLoaded) return;
    const content = config.getContentById(currentContext.contentId);
    if (!content) return;
    const parsed = parseCacheKey(currentContext.cacheKey);
    if (!parsed) return;

    const hasCacheData = restoreCacheByKey(
      currentContext.cacheKey,
      parsed.contentId,
      parsed.contentTab,
      parsed.filterTab,
      content
    );
    if (!hasCacheData) {
      const filterConfigs = getFiltersConfig(content, parsed.contentTab, parsed.filterTab);
      const filtersToUse = initializeFilters(filterConfigs, parsed.filterTab);
      fetchData(parsed.contentTab, 1, filtersToUse, parsed.filterTab);
    }
  }, [
    currentContext?.cacheKey,
    filterDataLoaded,
    config,
    restoreCacheByKey,
    fetchData,
    currentContext?.contentId,
    initializeFilters,
    getFiltersConfig,
  ]);

  /** 切换 contentTab，从缓存或配置默认值获取 filterTab */
  const handleTabChange = useCallback(
    (tab: string) => {
      if (!currentContentId) return;

      const content = config.getContentById(currentContentId);
      if (!content) return;

      // 从缓存或配置默认值获取新 contentTab 对应的 filterTab
      const filterTab = getFilterTabForContentTab(content, currentContentId, tab);
      const cacheKey = getCacheKey(currentContentId, tab, filterTab);

      updateContentSelection(currentContentId, tab, filterTab);
      setCurrentContext({ cacheKey, contentId: currentContentId });
    },
    [
      currentContentId,
      config,
      getCacheKey,
      getFilterTabForContentTab,
      updateContentSelection,
      setCurrentContext,
    ]
  );
  /** 切换 filterTab, 更新 cacheKey */
  const handleFilterTabChange = useCallback(
    async (filterTab: string) => {
      const cacheKey = getCacheKey(currentContentId, currentTab, filterTab);

      updateContentSelection(currentContentId, currentTab, filterTab);
      setCurrentContext({ cacheKey, contentId: currentContentId });
    },
    [currentContentId, currentTab, getCacheKey, updateContentSelection, setCurrentContext]
  );
  const loadMore = useCallback(async () => {
    if (loading || !hasMore || !currentContentId || !currentTab || !currentContext?.cacheKey) {
      return;
    }
    const content = config.getContentById(currentContentId);
    if (!content) {
      return;
    }
    // 从 currentContext.cacheKey 解析出 filterTab
    const parsed = parseCacheKey(currentContext.cacheKey);
    if (!parsed) {
      return;
    }
    const filterTab = parsed.filterTab;
    try {
      await fetchData(currentTab, currentPage + 1, filters, filterTab);
    } catch (error) {
      console.error('Failed to load more:', error);
    }
  }, [
    loading,
    hasMore,
    currentPage,
    currentTab,
    currentContentId,
    currentContext?.cacheKey,
    config,
    fetchData,
    filters,
  ]);

  const handleModelAction = useCallback(
    async (item: ListItem) => {
      try {
        const result = config.handleSelect(item);
        onSelect(result);
        onClose();
      } catch (error) {
        console.error('Failed to handle model selection:', error);
      }
    },
    [config, onSelect, onClose]
  );

  const handleDetailClick = useCallback((item: ListItem) => {
    setSelectedItem(item);
    setDetailDialogOpen(true);
  }, []);

  const handleDetailLoad = useCallback(
    (item: ListItem) => {
      setDetailDialogOpen(false);
      handleModelAction(item);
    },
    [handleModelAction]
  );
  const handleFilterChange = useCallback(
    (newFilters: Record<string, any>) => {
      if (!currentContentId || !currentTab) return;
      const content = config.getContentById(currentContentId);
      if (!content) return;
      const contentTab = currentTab;
      // 从 newFilters 中获取 filterTab（从 tabs 字段），这是用户主动改变的结果
      const filterTabFromFilters = newFilters.tabs || filters.tabs || '';
      // 获取对应的 filterConfigs 来验证 filterTab 是否有效
      const filterConfigs = getFiltersConfig(content, contentTab, filterTabFromFilters);
      // 验证 filterTab 是否在配置中，如果不在则使用配置的默认值
      const tabsFilter = filterConfigs.find(f => f.type === 'tabs');
      const tabsList = tabsFilter?.tabs || [];
      let filterTab = filterTabFromFilters;
      if (tabsFilter && tabsList.length > 0) {
        // 验证 filterTab 是否有效
        if (!tabsList.some((tab: any) => tab.id === filterTab)) {
          filterTab = tabsFilter.defaultValue || tabsList[0]?.id || '';
        }
      } else {
        filterTab = '';
      }

      const cacheKey = getCacheKey(currentContentId, contentTab, filterTab);

      setFilters(newFilters);
      updateContentSelection(currentContentId, contentTab, filterTab);
      setCurrentContext({ cacheKey, contentId: currentContentId });
      fetchData(contentTab, 1, newFilters, filterTab);
    },
    [
      currentTab,
      currentContentId,
      filters,
      config,
      getCacheKey,
      getFiltersConfig,
      updateContentSelection,
      setCurrentContext,
      fetchData,
    ]
  );
  if (!filterDataLoaded) {
    return (
      <div className="flex justify-center items-center h-full w-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }
  const currentContent = currentContentId
    ? config.getContentById(currentContentId)
    : allContents.length === 1
      ? allContents[0]
      : null;
  const tabs = currentContent?.tabs || [];
  // 获取当前 contentTab 和 filterTab 对应的 filterConfigs
  const currentFilterConfigs =
    currentContent && currentTab && filters.tabs
      ? getFiltersConfig(currentContent, currentTab, filters.tabs)
      : currentContent && currentTab
        ? (() => {
            const contentTabConfigs = currentContent.filterConfigs[currentTab];
            if (contentTabConfigs) {
              const firstFilterTab = Object.keys(contentTabConfigs)[0];
              return firstFilterTab ? contentTabConfigs[firstFilterTab] : [];
            }
            return [];
          })()
        : [];
  return (
    <div className="flex-1  h-full">
      <div className="flex flex-col h-full px-6 py-10" style={{ position: 'relative', zIndex: 1 }}>
        <div className="p-0 sticky top-0 z-20">
          {tabs.length > 1 && (
            <DialogTabs
              key={currentContentId}
              tabs={tabs}
              currentTab={currentTab}
              onTabChange={handleTabChange}
            >
              <DialogFilterBar
                filters={currentFilterConfigs}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterTabChange={handleFilterTabChange}
              />
            </DialogTabs>
          )}
          {tabs.length <= 1 && (
            <DialogFilterBar
              filters={currentFilterConfigs}
              filterValues={filters}
              onFilterChange={handleFilterChange}
              onFilterTabChange={handleFilterTabChange}
            />
          )}
        </div>
        <DialogGrid
          key={filterChange.current ? 1 : 0 + currentContentId + (currentContext?.cacheKey || '')}
          items={models}
          loading={loading}
          hasMore={hasMore}
          onLoadMore={loadMore}
          onItemAction={handleModelAction}
          cacheKey={currentContext?.cacheKey || ''}
          onDetailClick={handleDetailClick}
        />
        <DetailDialog
          open={detailDialogOpen}
          item={selectedItem}
          currentTab={currentTab}
          config={config}
          cacheKey={currentContext?.cacheKey || ''}
          onClose={() => {
            if (selectedItem && selectedItem?.metadata?.type === 'Workflow') {
              clearCacheByKey('my/my_fork/workflow');
            } else {
              clearCacheByKey('my/my_fork/models');
            }
            if (currentTab === 'my_fork') {
              setTimeout(() => {
                fetchData(currentTab, 1, filters, currentTab);
              }, 1000);
            }
            setDetailDialogOpen(false);
          }}
          onLoad={handleDetailLoad}
        />
      </div>
    </div>
  );
}
