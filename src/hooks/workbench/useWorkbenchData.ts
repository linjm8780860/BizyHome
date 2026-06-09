import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { BreadcrumbItem, ComfyFolder, OrderBy, SortOption, Workflow } from '@/types/workbench';
import { readWorkbenchNavState } from '@/utils/workbenchNav';
import { fetchDraftList, fetchFolderList } from '@/services/workbenchService';
import {
  DEFAULT_ORDER,
  DEFAULT_SORT,
  FOLDER_LOAD_BATCH_SIZE,
  FOLDER_PAGE_SIZE_DEFAULT,
  ROOT_FOLDER_ID,
  ROOT_FOLDER_NAME,
  WORKFLOW_PAGE_SIZE,
} from '@/constants/workbench';
import { safeAwait, debounce } from '@/utils/utils';

const defaultBreadcrumbs: BreadcrumbItem[] = [{ id: ROOT_FOLDER_ID, name: ROOT_FOLDER_NAME }];

export function useWorkbenchData() {
  const searchParams = useSearchParams();

  // === Navigation ===
  const [currentFolderId, setCurrentFolderId] = useState<number>(ROOT_FOLDER_ID);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>(defaultBreadcrumbs);
  const [navInitialized, setNavInitialized] = useState(false);
  const [isRestored, setIsRestored] = useState(false);
  const restoredHandledRef = useRef(false);

  // === Folder list (cumulative loading + sliding viewport) ===
  // loadedFolders is the cumulative buffer of every card we've fetched.
  // The visible "page" is derived as a slice [viewportOffset, +folderPageSize).
  // jumpFolders shifts viewportOffset by an arbitrary card count (not page).
  const [loadedFolders, setLoadedFolders] = useState<ComfyFolder[]>([]);
  const [foldersTotal, setFoldersTotal] = useState<number>(0);
  const [foldersLoading, setFoldersLoading] = useState<boolean>(true);
  const [folderPageSize, setFolderPageSize] = useState<number>(FOLDER_PAGE_SIZE_DEFAULT);
  const [viewportOffset, setViewportOffset] = useState<number>(0);
  const loadingMoreFoldersRef = useRef<boolean>(false);
  const loadedFoldersRef = useRef<ComfyFolder[]>([]);
  const foldersTotalRef = useRef<number>(0);
  const folderPageSizeRef = useRef<number>(FOLDER_PAGE_SIZE_DEFAULT);

  useEffect(() => {
    loadedFoldersRef.current = loadedFolders;
  }, [loadedFolders]);
  useEffect(() => {
    foldersTotalRef.current = foldersTotal;
  }, [foldersTotal]);
  useEffect(() => {
    folderPageSizeRef.current = folderPageSize;
  }, [folderPageSize]);

  const foldersLoadingRef = useRef<boolean>(true);
  useEffect(() => {
    foldersLoadingRef.current = foldersLoading;
  }, [foldersLoading]);
  // === Workflow infinite scroll (append) ===
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [workflowsTotal, setWorkflowsTotal] = useState<number>(0);
  const [workflowsPage, setWorkflowsPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [workflowsInitialLoading, setWorkflowsInitialLoading] = useState<boolean>(true);
  const [workflowsMoreLoading, setWorkflowsMoreLoading] = useState<boolean>(false);

  const [unfilteredFoldersTotal, setUnfilteredFoldersTotal] = useState<number>(0);
  const [unfilteredWorkflowsTotal, setUnfilteredWorkflowsTotal] = useState<number>(0);

  // === Filters ===
  const [folderSearchKeyword, setFolderSearchKeyword] = useState<string>('');
  const [workflowSearchKeyword, setWorkflowSearchKeyword] = useState<string>('');
  const [sortOption, setSortOption] = useState<SortOption>(DEFAULT_SORT);
  const [orderBy, setOrderBy] = useState<OrderBy>(DEFAULT_ORDER);

  // === Batch ===
  const [isBatchMode, setIsBatchMode] = useState<boolean>(false);
  const [selectedWorkflows, setSelectedWorkflows] = useState<Set<number>>(new Set());

  // === Refs for async safety ===
  const isMounted = useRef(true);
  const folderAbortRef = useRef<AbortController | null>(null);
  const workflowAbortRef = useRef<AbortController | null>(null);
  const searchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const workflowSearchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const initialLoadDoneRef = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      folderAbortRef.current?.abort();
      workflowAbortRef.current?.abort();
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (workflowSearchTimerRef.current) clearTimeout(workflowSearchTimerRef.current);
    };
  }, []);

  // Restore folder navigation when returning from comfy-ui (URL folder_id + sessionStorage)
  useEffect(() => {
    const handleReset = () => {
      setCurrentFolderId(ROOT_FOLDER_ID);
      setBreadcrumbs([{ id: ROOT_FOLDER_ID, name: ROOT_FOLDER_NAME }]);
      setFolderSearchKeyword('');
      setWorkflowSearchKeyword('');
    };
    window.addEventListener('workbench-nav-reset', handleReset);
    return () => window.removeEventListener('workbench-nav-reset', handleReset);
  }, []);

  useEffect(() => {
    const restoredNav = readWorkbenchNavState(searchParams?.get('folder_id'));
    const targetFolderId = restoredNav ? restoredNav.folderId : ROOT_FOLDER_ID;

    if (typeof window !== 'undefined') {
      const historyState = window.history.state;
      const cached = historyState?.workbenchState;

      if (cached && cached.folderId === targetFolderId) {
        setCurrentFolderId(cached.folderId);
        setBreadcrumbs(cached.breadcrumbs);
        setLoadedFolders(cached.loadedFolders);
        setFoldersTotal(cached.foldersTotal);
        setViewportOffset(cached.viewportOffset);
        setFolderPageSize(cached.folderPageSize);
        setWorkflows(cached.workflows);
        setWorkflowsTotal(cached.workflowsTotal);
        setWorkflowsPage(cached.workflowsPage);
        setHasMore(cached.hasMore);
        setFolderSearchKeyword(cached.folderSearchKeyword);
        setWorkflowSearchKeyword(cached.workflowSearchKeyword);
        setSortOption(cached.sortOption);
        setOrderBy(cached.orderBy);
        setUnfilteredFoldersTotal(cached.unfilteredFoldersTotal ?? 0);
        setUnfilteredWorkflowsTotal(cached.unfilteredWorkflowsTotal ?? 0);
        setFoldersLoading(false);
        setWorkflowsInitialLoading(false);
        setIsRestored(true);
        setNavInitialized(true);
        return;
      }
    }

    if (restoredNav) {
      setCurrentFolderId(restoredNav.folderId);
      setBreadcrumbs(restoredNav.breadcrumbs);
    }
    setNavInitialized(true);
  }, [searchParams]);

  // Replace: reset list and load page 1.
  const reloadFolders = useCallback(
    async (folder_id: number, sort: SortOption, order: OrderBy, keyword: string) => {
      folderAbortRef.current?.abort();
      const ctrl = new AbortController();
      folderAbortRef.current = ctrl;

      if (isMounted.current) setFoldersLoading(true);

      const [err, res] = await safeAwait(
        fetchFolderList(folder_id, 1, FOLDER_LOAD_BATCH_SIZE, sort, order, keyword, ctrl.signal)
      );
      if (!isMounted.current || ctrl.signal.aborted || folderAbortRef.current !== ctrl) return;

      if (err || !res) {
        setFoldersLoading(false);
        return;
      }

      const list = res.data.list || [];
      setLoadedFolders(list);
      loadedFoldersRef.current = list;
      const reportedTotal = res.data.total || 0;
      setFoldersTotal(reportedTotal);
      foldersTotalRef.current = reportedTotal;
      if (keyword === '') {
        setUnfilteredFoldersTotal(reportedTotal);
      }
      setViewportOffset(0);
      setFoldersLoading(false);
    },
    []
  );

  // Append: load the next batch and merge (dedup by id).
  const loadMoreFoldersInternal = useCallback(
    async (folder_id: number, sort: SortOption, order: OrderBy, keyword: string) => {
      if (loadingMoreFoldersRef.current) return;
      loadingMoreFoldersRef.current = true;
      try {
        const loadedLen = loadedFoldersRef.current.length;
        const nextPage = Math.floor(loadedLen / FOLDER_LOAD_BATCH_SIZE) + 1;

        const ctrl = new AbortController();
        folderAbortRef.current = ctrl;
        const [err, res] = await safeAwait(
          fetchFolderList(
            folder_id,
            nextPage,
            FOLDER_LOAD_BATCH_SIZE,
            sort,
            order,
            keyword,
            ctrl.signal
          )
        );
        if (!isMounted.current || ctrl.signal.aborted || folderAbortRef.current !== ctrl) return;
        if (err || !res) return;

        const list = res.data.list || [];
        const reportedTotal = res.data.total || 0;
        setLoadedFolders(prev => {
          const seen = new Set(prev.map(f => f.id));
          const merged = [...prev, ...list.filter(f => !seen.has(f.id))];
          loadedFoldersRef.current = merged;
          return merged;
        });
        setFoldersTotal(reportedTotal);
        foldersTotalRef.current = reportedTotal;
      } finally {
        loadingMoreFoldersRef.current = false;
      }
    },
    []
  );

  const loadWorkflows = useCallback(
    async (
      folder_id: number,
      page: number,
      sort: SortOption,
      order: OrderBy,
      keyword: string,
      mode: 'replace' | 'append'
    ) => {
      // Only cancel previous on replace - appending should never abort itself
      if (mode === 'replace') {
        workflowAbortRef.current?.abort();
      }
      const ctrl = new AbortController();
      workflowAbortRef.current = ctrl;

      if (mode === 'replace') {
        if (isMounted.current) setWorkflowsInitialLoading(true);
      } else {
        if (isMounted.current) setWorkflowsMoreLoading(true);
      }

      const [err, res] = await safeAwait(
        fetchDraftList(folder_id, page, WORKFLOW_PAGE_SIZE, sort, order, keyword, ctrl.signal)
      );
      if (!isMounted.current || ctrl.signal.aborted || workflowAbortRef.current !== ctrl) return;

      if (err || !res) {
        setWorkflowsInitialLoading(false);
        setWorkflowsMoreLoading(false);
        return;
      }

      const list = res.data.list || [];
      if (mode === 'replace') {
        setWorkflows(list);
      } else {
        setWorkflows(prev => {
          const seen = new Set(prev.map(w => w.id));
          const filtered = list.filter(w => !seen.has(w.id));
          return [...prev, ...filtered];
        });
      }
      const reportedTotal = res.data.total || 0;
      setWorkflowsTotal(reportedTotal);
      if (keyword === '' && mode === 'replace') {
        setUnfilteredWorkflowsTotal(reportedTotal);
      }
      setHasMore(list.length === WORKFLOW_PAGE_SIZE);
      setWorkflowsPage(page);
      setWorkflowsInitialLoading(false);
      setWorkflowsMoreLoading(false);
    },
    []
  );
  // Refresh both, reset to page 1
  const refreshAll = useCallback(() => {
    reloadFolders(currentFolderId, sortOption, orderBy, folderSearchKeyword);
    loadWorkflows(currentFolderId, 1, sortOption, orderBy, workflowSearchKeyword, 'replace');
  }, [
    currentFolderId,
    sortOption,
    orderBy,
    folderSearchKeyword,
    workflowSearchKeyword,
    reloadFolders,
    loadWorkflows,
  ]);

  // Refresh only workflow list (used after move/delete/copy)
  const refreshWorkflows = useCallback(() => {
    loadWorkflows(currentFolderId, 1, sortOption, orderBy, workflowSearchKeyword, 'replace');
  }, [currentFolderId, sortOption, orderBy, workflowSearchKeyword, loadWorkflows]);

  // Refresh only folder list (used after folder mutate)
  const refreshFolders = useCallback(() => {
    reloadFolders(currentFolderId, sortOption, orderBy, folderSearchKeyword);
  }, [currentFolderId, sortOption, orderBy, folderSearchKeyword, reloadFolders]);

  const loadMoreWorkflows = useCallback(() => {
    if (workflowsMoreLoading || workflowsInitialLoading || !hasMore) return;
    loadWorkflows(
      currentFolderId,
      workflowsPage + 1,
      sortOption,
      orderBy,
      workflowSearchKeyword,
      'append'
    );
  }, [
    workflowsMoreLoading,
    workflowsInitialLoading,
    hasMore,
    workflowsPage,
    currentFolderId,
    sortOption,
    orderBy,
    workflowSearchKeyword,
    loadWorkflows,
  ]);

  // Shift the viewport by an arbitrary number of cards (positive = forward).
  // Clamped so the viewport never slides past loaded data or past API total.
  const jumpFolders = useCallback((delta: number) => {
    if (!delta) return;
    setViewportOffset(prev => {
      const loaded = loadedFoldersRef.current.length;
      const total = foldersTotalRef.current;
      const pageSize = folderPageSizeRef.current;
      // Cannot show past what we have loaded; also cap by server total when known.
      const capCount = total > 0 ? Math.min(total, loaded) : loaded;
      const maxOffset = Math.max(0, capCount - pageSize);
      const next = Math.min(Math.max(0, prev + delta), maxOffset);
      return next;
    });
  }, []);
  // Auto-load more when viewport needs rows we have not fetched yet.
  useEffect(() => {
    if (loadingMoreFoldersRef.current) return;
    if (foldersTotal > 0 && loadedFolders.length >= foldersTotal) return;

    const needTail = viewportOffset + folderPageSize;
    const prefetch = Math.ceil(FOLDER_LOAD_BATCH_SIZE / 2);
    if (loadedFolders.length < needTail + prefetch) {
      loadMoreFoldersInternal(currentFolderId, sortOption, orderBy, folderSearchKeyword);
    }
  }, [
    viewportOffset,
    folderPageSize,
    loadedFolders.length,
    foldersTotal,
    currentFolderId,
    sortOption,
    orderBy,
    folderSearchKeyword,
    loadMoreFoldersInternal,
  ]);

  // Update page size from outside (e.g. responsive folder section).
  // Just updates the slice width; no reload needed since buffer is cumulative.
  // Clamps viewportOffset so the new viewport stays within total.
  const updateFolderPageSize = useCallback(
    (next: number) => {
      if (next <= 0 || next === folderPageSize) return;
      setFolderPageSize(next);
      setViewportOffset(prev => {
        const loaded = loadedFoldersRef.current.length;
        const total = foldersTotalRef.current;
        const capCount = total > 0 ? Math.min(total, loaded) : loaded;
        const maxOffset = Math.max(0, capCount - next);
        return Math.min(prev, maxOffset);
      });
    },
    [folderPageSize]
  );
  const debouncedSyncHistory = useMemo(() => {
    return debounce((state: any) => {
      if (typeof window === 'undefined') return;
      try {
        const currentState = window.history.state || {};
        window.history.replaceState(
          {
            ...currentState,
            workbenchState: state,
          },
          ''
        );
      } catch (e) {
        console.warn('Failed to sync state to history.state:', e);
      }
    }, 500);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      debouncedSyncHistory.cancel?.();
    };
  }, [debouncedSyncHistory]);

  // Synchronize state to window.history.state
  useEffect(() => {
    if (!navInitialized || !initialLoadDoneRef.current) return;
    debouncedSyncHistory({
      folderId: currentFolderId,
      breadcrumbs,
      loadedFolders,
      foldersTotal,
      viewportOffset,
      folderPageSize,
      workflows,
      workflowsTotal,
      workflowsPage,
      hasMore,
      folderSearchKeyword,
      workflowSearchKeyword,
      sortOption,
      orderBy,
      unfilteredFoldersTotal,
      unfilteredWorkflowsTotal,
    });
  }, [
    navInitialized,
    currentFolderId,
    breadcrumbs,
    loadedFolders,
    foldersTotal,
    viewportOffset,
    folderPageSize,
    workflows,
    workflowsTotal,
    workflowsPage,
    hasMore,
    folderSearchKeyword,
    workflowSearchKeyword,
    sortOption,
    orderBy,
    unfilteredFoldersTotal,
    unfilteredWorkflowsTotal,
    debouncedSyncHistory,
  ]);

  // Initial load + reload on sort/folder/order change
  useEffect(() => {
    if (!navInitialized) return;
    if (isRestored && !restoredHandledRef.current) {
      restoredHandledRef.current = true;
      initialLoadDoneRef.current = true;
      return;
    }
    reloadFolders(currentFolderId, sortOption, orderBy, folderSearchKeyword);
    loadWorkflows(currentFolderId, 1, sortOption, orderBy, workflowSearchKeyword, 'replace');
    initialLoadDoneRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navInitialized, currentFolderId, sortOption, orderBy]);

  // Folder Search debounce
  useEffect(() => {
    if (!navInitialized || !initialLoadDoneRef.current) return;
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      reloadFolders(currentFolderId, sortOption, orderBy, folderSearchKeyword);
    }, 300);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folderSearchKeyword]);

  // Workflow Search debounce
  useEffect(() => {
    if (!navInitialized || !initialLoadDoneRef.current) return;
    if (workflowSearchTimerRef.current) clearTimeout(workflowSearchTimerRef.current);
    workflowSearchTimerRef.current = setTimeout(() => {
      loadWorkflows(currentFolderId, 1, sortOption, orderBy, workflowSearchKeyword, 'replace');
    }, 300);
    return () => {
      if (workflowSearchTimerRef.current) clearTimeout(workflowSearchTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowSearchKeyword]);

  const folders = useMemo(
    () => loadedFolders.slice(viewportOffset, viewportOffset + folderPageSize),
    [loadedFolders, viewportOffset, folderPageSize]
  );

  const navigateToFolder = useCallback((folder: ComfyFolder) => {
    if (foldersLoadingRef.current) return;
    setBreadcrumbs(prev => {
      const last = prev[prev.length - 1];
      if (last && last.id === folder.id) {
        return prev;
      }
      setCurrentFolderId(folder.id);
      return [...prev, { id: folder.id, name: folder.name }];
    });
    setFolderSearchKeyword('');
    setWorkflowSearchKeyword('');
    setIsBatchMode(false);
    setSelectedWorkflows(new Set());
  }, []);

  const navigateToBreadcrumb = useCallback(
    (index: number) => {
      if (foldersLoadingRef.current) return;
      const target = breadcrumbs[index];
      if (!target) return;
      setCurrentFolderId(target.id);
      setBreadcrumbs(prev => prev.slice(0, index + 1));
      setFolderSearchKeyword('');
      setWorkflowSearchKeyword('');
      setIsBatchMode(false);
      setSelectedWorkflows(new Set());
    },
    [breadcrumbs]
  );

  const handleSortChange = useCallback((sort: SortOption, order: OrderBy) => {
    setSortOption(sort);
    setOrderBy(order);
  }, []);

  const renameWorkflowLocally = useCallback((workflowId: number, newName: string) => {
    setWorkflows(prev => prev.map(w => (w.id === workflowId ? { ...w, name: newName } : w)));
  }, []);

  const renameFolderLocally = useCallback((folderId: number, newName: string) => {
    const updated = loadedFoldersRef.current.map(f =>
      f.id === folderId ? { ...f, name: newName } : f
    );
    setLoadedFolders(updated);
    loadedFoldersRef.current = updated;
  }, []);

  const moveWorkflowLocally = useCallback((draftId: number, targetFolderId: number) => {
    setWorkflows(prev => prev.filter(w => w.id !== draftId));
    setWorkflowsTotal(prev => Math.max(0, prev - 1));
    setUnfilteredWorkflowsTotal(prev => Math.max(0, prev - 1));

    const updated = loadedFoldersRef.current.map(f =>
      f.id === targetFolderId ? { ...f, draft_count: (f.draft_count || 0) + 1 } : f
    );
    setLoadedFolders(updated);
    loadedFoldersRef.current = updated;
  }, []);

  const moveFolderLocally = useCallback((sourceFolderId: number, targetFolderId: number) => {
    const updated = loadedFoldersRef.current
      .filter(f => f.id !== sourceFolderId)
      .map(f =>
        f.id === targetFolderId ? { ...f, sub_folder_count: (f.sub_folder_count || 0) + 1 } : f
      );

    setLoadedFolders(updated);
    loadedFoldersRef.current = updated;
    setFoldersTotal(prev => Math.max(0, prev - 1));
    setUnfilteredFoldersTotal(prev => Math.max(0, prev - 1));
  }, []);

  return {
    // Navigation
    currentFolderId,
    breadcrumbs,
    navigateToFolder,
    navigateToBreadcrumb,
    isRestored,

    // Folders (sliding viewport over a cumulative buffer)
    folders,
    loadedFolders,
    foldersTotal,
    foldersBufferLength: loadedFolders.length,
    foldersLoading,
    folderPageSize,
    viewportOffset,
    jumpFolders,
    updateFolderPageSize,

    // Workflows
    workflows,
    workflowsTotal,
    workflowsPage,
    workflowsInitialLoading,
    workflowsMoreLoading,
    hasMore,
    loadMoreWorkflows,
    // Filters
    folderSearchKeyword,
    setFolderSearchKeyword,
    workflowSearchKeyword,
    setWorkflowSearchKeyword,
    sortOption,
    orderBy,
    handleSortChange,

    // Batch
    isBatchMode,
    setIsBatchMode,
    selectedWorkflows,
    setSelectedWorkflows,

    // Refresh
    refreshAll,
    refreshWorkflows,
    refreshFolders,

    // Local Mutation Helpers
    renameWorkflowLocally,
    renameFolderLocally,
    moveWorkflowLocally,
    moveFolderLocally,

    // Unfiltered totals
    unfilteredFoldersTotal,
    unfilteredWorkflowsTotal,
    setUnfilteredFoldersTotal,
    setUnfilteredWorkflowsTotal,
  };
}
