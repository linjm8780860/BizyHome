import { useCallback, useEffect, useRef, useState } from 'react';

export interface LoadPageResult<T> {
  items: T[];
  total?: number;
  hasMore?: boolean;
}

export interface UseInfiniteScrollOptions<T> {
  loadPage: (page: number, pageSize: number) => Promise<LoadPageResult<T>>;
  initialPage?: number;
  pageSize?: number;
  threshold?: number; // 触底阈值(px)
  autoLoad?: boolean; // 是否自动加载首页
  enabled?: boolean; // 是否启用
  getItemId?: (item: T) => string | number; // 可选：用于追加时去重
}

export function useInfiniteScroll<T>(options: UseInfiniteScrollOptions<T>) {
  const {
    initialPage = 1,
    pageSize = 10,
    threshold = 200,
    autoLoad = true,
    enabled = true,
  } = options;

  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState<number>(initialPage);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(autoLoad);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [total, setTotal] = useState<number | null>(null);

  const isLoadingRef = useRef<boolean>(false);
  const loadPageRef = useRef(options.loadPage);
  const getItemIdRef = useRef(options.getItemId);

  // 保持 loadPage 引用稳定，避免父组件每次渲染导致 Hook 认为依赖变化
  useEffect(() => {
    loadPageRef.current = options.loadPage;
  }, [options.loadPage]);
  useEffect(() => {
    getItemIdRef.current = options.getItemId;
  }, [options.getItemId]);

  const mergeUnique = useCallback((prev: T[], next: T[]): T[] => {
    const getId = getItemIdRef.current;
    if (!getId) return [...prev, ...next];
    const map = new Map<string | number, T>();
    for (const item of prev) map.set(getId(item), item);
    for (const item of next) {
      const id = getId(item);
      if (!map.has(id)) map.set(id, item);
    }
    return Array.from(map.values());
  }, []);

  const evaluateHasMore = useCallback(
    (result: LoadPageResult<T>, currentPage: number) => {
      if (typeof result.hasMore === 'boolean') return result.hasMore;
      if (typeof result.total === 'number') {
        const totalPages = Math.ceil(result.total / pageSize);
        return currentPage < totalPages;
      }
      return (result.items?.length || 0) >= pageSize;
    },
    [pageSize]
  );

  const loadFirstPage = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    isLoadingRef.current = true;
    try {
      const result = await loadPageRef.current(initialPage, pageSize);
      const first = result.items || [];
      setItems(getItemIdRef.current ? mergeUnique([], first) : first);
      setPage(initialPage);
      setHasMore(evaluateHasMore(result, initialPage));
      setTotal(typeof result.total === 'number' ? result.total : null);
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
    }
  }, [enabled, evaluateHasMore, initialPage, pageSize]);

  const loadMore = useCallback(async () => {
    if (!enabled || !hasMore || isLoadingRef.current) return;
    isLoadingRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const result = await loadPageRef.current(nextPage, pageSize);
      setItems(prev => mergeUnique(prev, result.items || []));
      setPage(nextPage);
      setHasMore(evaluateHasMore(result, nextPage));
      setTotal(prevTotal => (typeof result.total === 'number' ? result.total : prevTotal));
    } finally {
      setLoadingMore(false);
      isLoadingRef.current = false;
    }
  }, [enabled, evaluateHasMore, hasMore, page, pageSize]);

  const reload = useCallback(async () => {
    setItems([]);
    setPage(initialPage);
    setHasMore(true);
    return loadFirstPage();
  }, [initialPage, loadFirstPage]);

  useEffect(() => {
    if (!autoLoad) return;
    loadFirstPage();
  }, [autoLoad, loadFirstPage]);

  useEffect(() => {
    if (!enabled) return;
    const onScroll = () => {
      if (isLoadingRef.current || !hasMore) return;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.offsetHeight;
      if (scrollTop + windowHeight >= docHeight - threshold) {
        loadMore();
      }
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, [enabled, hasMore, loadMore, threshold]);

  return {
    items,
    page,
    hasMore,
    loading,
    loadingMore,
    total,
    loadMore,
    reload,
    setItems,
  };
}

export default useInfiniteScroll;
