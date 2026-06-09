'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { modelzooService, CategoryStat, ModelZooListItem } from '@/services/modelzooService';
import ModelZooList from './ModelZooList';
import ModelZooGrid from './ModelZooGrid';
import SidebarFilter from './SidebarFilter';
import BaseModelFilter from './BaseModelFilter';
import TopToolbar from './TopToolbar';
import PricingDialog from './PricingDialog';
import ModelZooSearchBar from './ModelZooSearchBar';
import { SidebarFilterSkeleton } from './ModelZooSkeleton';
import { useModelzooFilterStore } from '@/store/modelzooFilterStore';
import { debounce } from '@/utils/utils';
import { useUserStore } from '@/store/userStore';

export default function ModelZoo() {
  const {
    selectedBaseModel: storedBaseModel,
    selectedCategories: storedCategories,
    sort: storedSort,
    layoutType: storedLayoutType,
    listKeyword,
    scrollTop: storedScrollTop,
    listData: storedListData,
    currentPage: storedCurrentPage,
    hasMore: storedHasMore,
    setSelectedBaseModel: storeSetSelectedBaseModel,
    setSelectedCategories: storeSetSelectedCategories,
    setSort: storeSetSort,
    setLayoutType: storeSetLayoutType,
    setListKeyword: storeSetListKeyword,
    setScrollTop: storeSetScrollTop,
    setListData: storeSetListData,
    setCurrentPage: storeSetCurrentPage,
    setHasMore: storeSetHasMore,
  } = useModelzooFilterStore();

  const { metadata: currentUser } = useUserStore();

  // 用 ref 缓存 scrollTop，避免滚动时高频写 store；只在卸载时一次性写入
  const scrollTopRef = useRef(storedScrollTop);

  const [layoutType, setLayoutType] = useState<'list' | 'grid'>(storedLayoutType);
  const [baseModels, setBaseModels] = useState<string[]>([]);
  const [categories, setCategories] = useState<CategoryStat[]>([]);

  const [pricingOpen, setPricingOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelZooListItem | null>(null);

  const handleShowPricing = useCallback((model: ModelZooListItem) => {
    setSelectedModel(model);
    setPricingOpen(true);
  }, []);

  const [selectedBaseModel, setSelectedBaseModel] = useState<string | undefined>(storedBaseModel);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(storedCategories);
  const [sort, setSort] = useState<'recently_add' | 'recommend'>(storedSort);
  const [keywordDraft, setKeywordDraft] = useState(listKeyword);
  const [isUrlInitialized, setIsUrlInitialized] = useState(false);

  const [listData, setListData] = useState<ModelZooListItem[]>(storedListData);
  const [loading, setLoading] = useState(storedListData.length === 0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(storedHasMore);

  const listScrollRef = useRef<HTMLDivElement>(null);
  const currentPageRef = useRef(storedCurrentPage);
  const isFetchingRef = useRef(false);
  const hasMoreRef = useRef(storedHasMore);
  const initialScrollRestored = useRef(false);
  const fetchIdRef = useRef(0); // 用于取消过时请求的竞态标识
  const isFirstMountRef = useRef(true);

  // 同步筛选条件到 store
  const handleBaseModelChange = useCallback(
    (val: string | undefined) => {
      setSelectedBaseModel(val);
      storeSetSelectedBaseModel(val);
      setSelectedCategories([]);
      storeSetSelectedCategories([]);
    },
    [storeSetSelectedBaseModel, storeSetSelectedCategories]
  );

  const handleCategoriesChange = useCallback(
    (cats: string[]) => {
      setSelectedCategories(cats);
      storeSetSelectedCategories(cats);
    },
    [storeSetSelectedCategories]
  );

  const handleSortChange = useCallback(
    (val: 'recently_add' | 'recommend') => {
      setSort(val);
      storeSetSort(val);
    },
    [storeSetSort]
  );

  const handleLayoutTypeChange = useCallback(
    (val: 'list' | 'grid') => {
      setLayoutType(val);
      storeSetLayoutType(val);
    },
    [storeSetLayoutType]
  );

  /** 与社区 ModelList 一致：输入即触发查询；写入 store 防抖 300ms，避免分类/列表双请求抖动 */
  const debouncedSetListKeyword = useMemo(
    () =>
      debounce((next: string) => {
        storeSetListKeyword(next);
      }, 300),
    [storeSetListKeyword]
  );

  useEffect(() => {
    return () => debouncedSetListKeyword.cancel();
  }, [debouncedSetListKeyword]);

  const handleKeywordDraftChange = useCallback(
    (next: string) => {
      setKeywordDraft(next);
      debouncedSetListKeyword(next);
    },
    [debouncedSetListKeyword]
  );

  /** Enter：立即同步到 store，不等待防抖 */
  const handleKeywordApplyNow = useCallback(
    (value: string) => {
      debouncedSetListKeyword.cancel();
      storeSetListKeyword(value);
    },
    [debouncedSetListKeyword, storeSetListKeyword]
  );

  const handleKeywordClear = useCallback(() => {
    debouncedSetListKeyword.cancel();
    setKeywordDraft('');
    storeSetListKeyword('');
  }, [debouncedSetListKeyword, storeSetListKeyword]);

  // 组件卸载时将滚动位置写入 store
  useEffect(() => {
    return () => {
      storeSetScrollTop(scrollTopRef.current);
    };
  }, [storeSetScrollTop]);

  // 1. 初始化从 URL 中获取参数，如果没有则使用 store 中的值并反向回填到 URL
  useEffect(() => {
    const url = new URL(window.location.href);
    const urlBaseModel = url.searchParams.get('base_model');
    const urlCategories = url.searchParams.get('categories');
    const urlSort = url.searchParams.get('sort');
    const urlKeyword = url.searchParams.get('keyword');

    let updatedBaseModel = storedBaseModel;
    let updatedCategories = storedCategories;
    let updatedSort = storedSort;
    let updatedKeyword = listKeyword;
    let shouldUpdateUrl = false;

    if (urlBaseModel !== null) {
      updatedBaseModel = urlBaseModel || undefined;
    } else if (storedBaseModel) {
      shouldUpdateUrl = true;
    }

    if (urlCategories !== null) {
      updatedCategories = urlCategories ? urlCategories.split(',') : [];
    } else if (storedCategories && storedCategories.length > 0) {
      shouldUpdateUrl = true;
    }

    if (urlSort !== null) {
      if (urlSort === 'recently_add' || urlSort === 'recommend') {
        updatedSort = urlSort as 'recently_add' | 'recommend';
      }
    } else if (storedSort) {
      shouldUpdateUrl = true;
    }

    if (urlKeyword !== null) {
      updatedKeyword = urlKeyword;
    } else if (listKeyword) {
      shouldUpdateUrl = true;
    }

    setSelectedBaseModel(updatedBaseModel);
    setSelectedCategories(updatedCategories);
    setSort(updatedSort);
    setKeywordDraft(updatedKeyword);

    storeSetSelectedBaseModel(updatedBaseModel);
    storeSetSelectedCategories(updatedCategories);
    storeSetSort(updatedSort);
    storeSetListKeyword(updatedKeyword);

    if (shouldUpdateUrl) {
      const nextUrl = new URL(window.location.href);
      if (updatedBaseModel) {
        nextUrl.searchParams.set('base_model', updatedBaseModel);
      } else {
        nextUrl.searchParams.delete('base_model');
      }

      if (updatedCategories.length > 0) {
        nextUrl.searchParams.set('categories', updatedCategories.join(','));
      } else {
        nextUrl.searchParams.delete('categories');
      }

      if (updatedSort) {
        nextUrl.searchParams.set('sort', updatedSort);
      } else {
        nextUrl.searchParams.delete('sort');
      }

      if (updatedKeyword) {
        nextUrl.searchParams.set('keyword', updatedKeyword);
      } else {
        nextUrl.searchParams.delete('keyword');
      }

      window.history.replaceState(
        null,
        '',
        `${nextUrl.pathname}?${nextUrl.searchParams.toString()}`
      );
    }

    setIsUrlInitialized(true);
  }, []);

  // 2. 监听查询状态的变化，并将状态同步至 URL 之中
  useEffect(() => {
    if (isUrlInitialized) {
      const url = new URL(window.location.href);
      let changed = false;

      const currentBaseModel = url.searchParams.get('base_model') || undefined;
      if (currentBaseModel !== selectedBaseModel) {
        if (selectedBaseModel) {
          url.searchParams.set('base_model', selectedBaseModel);
        } else {
          url.searchParams.delete('base_model');
        }
        changed = true;
      }

      const currentCategoriesStr = url.searchParams.get('categories') || '';
      const targetCategoriesStr = selectedCategories.join(',');
      if (currentCategoriesStr !== targetCategoriesStr) {
        if (targetCategoriesStr) {
          url.searchParams.set('categories', targetCategoriesStr);
        } else {
          url.searchParams.delete('categories');
        }
        changed = true;
      }

      const currentSort = url.searchParams.get('sort') || undefined;
      if (currentSort !== sort) {
        if (sort) {
          url.searchParams.set('sort', sort);
        } else {
          url.searchParams.delete('sort');
        }
        changed = true;
      }

      const currentKeyword = url.searchParams.get('keyword') || '';
      if (currentKeyword !== listKeyword) {
        if (listKeyword) {
          url.searchParams.set('keyword', listKeyword);
        } else {
          url.searchParams.delete('keyword');
        }
        changed = true;
      }

      if (changed) {
        const searchStr = url.searchParams.toString();
        const targetUrl = searchStr ? `${url.pathname}?${searchStr}` : url.pathname;
        window.history.replaceState(null, '', targetUrl);
      }
    }
  }, [selectedBaseModel, selectedCategories, sort, listKeyword, isUrlInitialized]);

  useEffect(() => {
    modelzooService
      .getBaseModelTags()
      .then((res: any) => {
        if (res?.data.tags) setBaseModels(res.data.tags);
        else setBaseModels([]);
      })
      .catch(err => {
        console.error(err);
        setBaseModels([]);
      });
  }, []);

  useEffect(() => {
    if (isUrlInitialized) {
      modelzooService
        .getCategories({
          base_model: selectedBaseModel,
          keyword: listKeyword.trim() || undefined,
        })
        .then((res: any) => {
          if (res?.data.list) setCategories(res.data.list);
          else setCategories([]);
        })
        .catch(err => {
          console.error(err);
          setCategories([]);
        });
    }
  }, [selectedBaseModel, listKeyword, isUrlInitialized, currentUser?.id]);

  const fetchData = useCallback(
    async (isLoadMore = false) => {
      if (isLoadMore && !hasMoreRef.current) return;

      // 非加载更多时，递增 fetchId 使旧请求结果失效
      const currentFetchId = isLoadMore ? fetchIdRef.current : ++fetchIdRef.current;
      isFetchingRef.current = true;

      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        currentPageRef.current = 1;
        storeSetCurrentPage(1);
        hasMoreRef.current = true;
        setHasMore(true);
        storeSetHasMore(true);
      }

      const pageToFetch = isLoadMore ? currentPageRef.current : 1;
      const pageSize = layoutType === 'grid' ? 15 : 16;

      try {
        const res = await modelzooService.getList({
          current: pageToFetch,
          page_size: pageSize,
          sort,
          keyword: listKeyword.trim() || undefined,
          base_model: selectedBaseModel,
          categories: selectedCategories.length > 0 ? selectedCategories : undefined,
        });

        // 旧请求返回时，丢弃其结果
        if (currentFetchId !== fetchIdRef.current) return;

        const newList = res.data?.list || [];

        if (isLoadMore) {
          setListData(prev => {
            const next = [...prev, ...newList];
            storeSetListData(next);
            return next;
          });
        } else {
          setListData(newList);
          storeSetListData(newList);
        }

        const more = newList.length === pageSize;
        hasMoreRef.current = more;
        setHasMore(more);
        storeSetHasMore(more);
        if (more) {
          currentPageRef.current = pageToFetch + 1;
          storeSetCurrentPage(pageToFetch + 1);
        } else {
          storeSetCurrentPage(pageToFetch);
        }
      } catch (err) {
        if (currentFetchId !== fetchIdRef.current) return;
        console.error(err);
        hasMoreRef.current = false;
        setHasMore(false);
        storeSetHasMore(false);
      } finally {
        if (currentFetchId === fetchIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
          isFetchingRef.current = false;
        }
      }
    },
    [
      sort,
      selectedBaseModel,
      selectedCategories,
      layoutType,
      listKeyword,
      storeSetCurrentPage,
      storeSetHasMore,
      storeSetListData,
    ]
  );

  // 找到真正的滚动容器（可能是 listScrollRef 本身，也可能是其祖先）
  const [scrollContainer, setScrollContainer] = useState<HTMLElement | null>(null);

  const findScrollContainer = useCallback((startEl: HTMLElement | null): HTMLElement | null => {
    let el = startEl;
    while (el) {
      const style = window.getComputedStyle(el);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        // 确保容器确实有滚动条或者高度受限
        if (el.scrollHeight > el.clientHeight || el === document.documentElement) {
          return el;
        }
      }
      el = el.parentElement;
    }
    return document.documentElement; // 兜底 to 根元素
  }, []);

  useEffect(() => {
    // 延迟一帧确保 DOM 已经完全渲染
    const timer = setTimeout(() => {
      const container = findScrollContainer(listScrollRef.current);
      setScrollContainer(container);
    }, 100);
    return () => clearTimeout(timer);
  }, [findScrollContainer, layoutType]); // 切换布局时重新检查一次

  // 记录滚动位置并检测加载更多
  const handleScroll = useCallback(() => {
    if (!scrollContainer) return;

    scrollTopRef.current = scrollContainer.scrollTop;

    // 滚动到底部附近触发
    const { scrollTop, clientHeight, scrollHeight } = scrollContainer;
    const threshold = 300; // 距离底部 300px 时触发

    if (
      hasMoreRef.current &&
      !isFetchingRef.current &&
      !loading &&
      !loadingMore &&
      scrollTop + clientHeight >= scrollHeight - threshold
    ) {
      fetchData(true);
    }
  }, [fetchData, scrollContainer, loading, loadingMore]);

  // 绑定滚动事件
  useEffect(() => {
    if (!scrollContainer) return;

    scrollContainer.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scrollContainer.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainer, handleScroll]);

  useEffect(() => {
    // 滚动容器未就绪，或 URL 参数尚未同步到 state 时，不重置/不请求
    if (!scrollContainer || !isUrlInitialized) return;

    // 首次挂载且 store 有列表缓存（详情返回）：跳过重置与重复请求
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      const latestListData = useModelzooFilterStore.getState().listData;
      if (latestListData.length > 0) {
        scrollTopRef.current = useModelzooFilterStore.getState().scrollTop;
        return;
      }
    }

    initialScrollRestored.current = false;
    scrollContainer.scrollTop = 0;
    scrollTopRef.current = 0;
    storeSetScrollTop(0);

    storeSetListData([]);
    storeSetCurrentPage(1);
    storeSetHasMore(true);
    currentPageRef.current = 1;
    hasMoreRef.current = true;

    fetchData(false);
  }, [
    sort,
    selectedBaseModel,
    selectedCategories,
    layoutType,
    listKeyword,
    scrollContainer,
    fetchData,
    isUrlInitialized,
    currentUser?.id,
    storeSetScrollTop,
    storeSetListData,
    storeSetCurrentPage,
    storeSetHasMore,
  ]);

  // 首屏数据加载完成后，还原滚动位置
  useEffect(() => {
    if (!loading && !initialScrollRestored.current && scrollTopRef.current > 0 && scrollContainer) {
      const restoreScroll = () => {
        if (scrollContainer) {
          scrollContainer.scrollTop = scrollTopRef.current;
        }
      };
      restoreScroll();
      const timer50 = setTimeout(restoreScroll, 50);
      const timer150 = setTimeout(restoreScroll, 150);
      const timer300 = setTimeout(restoreScroll, 300);
      initialScrollRestored.current = true;
      return () => {
        clearTimeout(timer50);
        clearTimeout(timer150);
        clearTimeout(timer300);
      };
    }
  }, [loading, scrollContainer]);

  const handleLoadMore = useCallback(() => {
    if (isFetchingRef.current || !hasMoreRef.current || loading || loadingMore) return;
    fetchData(true);
  }, [fetchData, loading, loadingMore]);

  return (
    <div className="w-full box-border pr-[48px] pl-[48px] mt-[24px]">
      <div className="w-full flex flex-col justify-start items-start min-h-0 flex-1">
        <div className="mb-[12px] w-full">
          <ModelZooSearchBar
            value={keywordDraft}
            onChange={handleKeywordDraftChange}
            onApplyNow={handleKeywordApplyNow}
            onClear={handleKeywordClear}
          />
        </div>
        <BaseModelFilter
          baseModels={baseModels}
          selected={selectedBaseModel}
          onSelect={handleBaseModelChange}
        />

        <div className="mt-[8px] box-border flex w-full shrink-0 flex-row flex-nowrap items-center justify-end">
          <a
            href="/pc/records"
            target="_blank"
            rel="noopener noreferrer"
            className="box-border mr-[20px] flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] border-[0.50px] border-solid border-[rgba(51,65,85,1)] bg-slate/700 px-4 transition-colors hover:bg-[rgba(51,65,85,1)]"
          >
            <span className="whitespace-nowrap font-['Inter'] text-[14px] font-normal leading-[24px] text-[rgba(241,245,249,1)]">
              查看调用记录
            </span>
          </a>
        </div>

        <div className="mt-[16px] box-border w-full flex flex-col">
          <div className="w-full rounded-[16px] box-border flex flex-row flex-nowrap justify-start items-stretch pt-[16px]">
            <div className="sticky top-0 h-[calc(100vh-64px)] shrink-0 overflow-y-auto scrollbar-custom self-start">
              {loading && categories.length === 0 ? (
                <SidebarFilterSkeleton />
              ) : (
                <SidebarFilter
                  categories={categories}
                  selected={selectedCategories}
                  onSelect={handleCategoriesChange}
                />
              )}
            </div>

            <div
              ref={listScrollRef}
              className="flex-1 rounded-lg border-[rgba(30,41,59,1)] border-solid border box-border shadow-md bg-[rgba(2,_6,_23,_1)] flex flex-col flex-nowrap justify-start items-start pt-[24px] pb-[24px] pl-[24px] ml-[48px] mb-[16px] overflow-y-auto"
            >
              <div className="w-full pr-[24px]">
                <TopToolbar
                  layoutType={layoutType}
                  setLayoutType={handleLayoutTypeChange}
                  sort={sort}
                  setSort={handleSortChange}
                />
              </div>

              <div className="w-full mt-[24px] flex flex-col">
                {layoutType === 'list' ? (
                  <ModelZooList
                    containerRef={{ current: scrollContainer } as any}
                    data={listData}
                    loading={loading}
                    loadingMore={loadingMore}
                    hasMore={hasMore}
                    onLoadMore={handleLoadMore}
                    onShowPricing={handleShowPricing}
                  />
                ) : (
                  <ModelZooGrid
                    containerRef={{ current: scrollContainer } as any}
                    data={listData}
                    loading={loading}
                    loadingMore={loadingMore}
                    hasMore={hasMore}
                    onLoadMore={handleLoadMore}
                    onShowPricing={handleShowPricing}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <PricingDialog
        endpoint={selectedModel?.endpoint}
        open={pricingOpen}
        onOpenChange={setPricingOpen}
      />
    </div>
  );
}
