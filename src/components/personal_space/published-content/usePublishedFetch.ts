import { useState, useCallback, useRef, useEffect } from 'react';
import { Model, McpServer } from '@/app/pc/community/types';
import { Creation } from '@/types/creations';
import { userspaceApi } from '@/services/userspaceService';
import { creationsService } from '@/services/creationsService';
import { clientFetch } from '@/utils/clientFetch';
import { SubTabType, getModelTypesForTab } from './utils';
import { useUserStore } from '@/store/userStore';

interface UsePublishedFetchProps {
  userId: string;
  type: 'published' | 'favorites';
  activeSubTab: SubTabType;
  keyword: string;
  sort: string;
  selectedModelTypes: string[];
  selectedBaseModels: string[];
  publicStatus: string;
  hasDraft: boolean | '';
}

import { eventManager } from '@/lib/eventManager';

export function usePublishedFetch({
  userId,
  type,
  activeSubTab,
  keyword,
  sort,
  selectedModelTypes,
  selectedBaseModels,
  publicStatus,
  hasDraft,
}: UsePublishedFetchProps) {
  const [creations, setCreations] = useState<Creation[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFirstLoad, setIsFirstLoad] = useState(true);

  const loadingRef = useRef(false);
  const isComponentMounted = useRef(true);

  const { metadata: currentUser } = useUserStore();

  useEffect(() => {
    const handleCreationUpdate = (data: any) => {
      setCreations(prev =>
        prev.map(item => {
          if (item.id === data.id) {
            return {
              ...item,
              liked: data.liked !== undefined ? data.liked : item.liked,
              forked: data.forked !== undefined ? data.forked : item.forked,
              counter: {
                ...item.counter,
                liked_count:
                  data.liked_count !== undefined
                    ? data.liked_count
                    : item.counter?.liked_count || 0,
                forked_count:
                  data.forked_count !== undefined
                    ? data.forked_count
                    : item.counter?.forked_count || 0,
              },
            };
          }
          return item;
        })
      );
    };

    eventManager.on('creation:update', handleCreationUpdate);
    return () => {
      eventManager.off('creation:update', handleCreationUpdate);
    };
  }, []);

  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
    };
  }, []);

  const fetchCreations = useCallback(
    async (page: number = 1, reset: boolean = false, silent: boolean = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (!silent) setLoading(true);

      try {
        const params: any = {
          current: page,
          page_size: 20,
          keyword: keyword.trim(),
          sort: sort || 'Recommend',
        };

        let response;
        if (type === 'published') {
          // 如果是查看自己的主页，调用 /my 接口
          // 如果是查看他人主页，调用 /{user_id} 接口
          if (currentUser?.id && userId === currentUser.id) {
            response = await creationsService.getMyCreations(params);
          } else {
            response = await creationsService.getUserCreations(userId, params);
          }
        } else {
          // 我收藏的
          response = await creationsService.getMyForkedCreations(params);
        }

        if (!isComponentMounted.current) return;

        if (response?.data) {
          const newList = response.data.list || [];
          setCreations(prev => (reset || page === 1 ? newList : [...prev, ...newList]));
          setHasMore(newList.length === 20);
          setCurrentPage(page);
        }
      } catch (error) {
        console.error('Failed to fetch creations:', error);
      } finally {
        if (!silent) setLoading(false);
        loadingRef.current = false;
        if (isFirstLoad) setIsFirstLoad(false);
      }
    },
    [keyword, sort, type, isFirstLoad, userId, currentUser]
  );

  const fetchModels = useCallback(
    async (page: number = 1, reset: boolean = false, silent: boolean = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (!silent) setLoading(true);

      try {
        const modelTypes =
          selectedModelTypes.length > 0 ? selectedModelTypes : getModelTypesForTab(activeSubTab);
        const params: any = {
          current: type === 'published' ? page : page.toString(),
          page_size: type === 'published' ? 20 : '20',
          keyword: keyword.trim(),
          sort,
        };

        if (modelTypes.length > 0) params.model_types = modelTypes;
        if (selectedBaseModels.length > 0) params.base_models = selectedBaseModels;

        if (type === 'published') {
          if (publicStatus === 'public') params.public = true;
          else if (publicStatus === 'private') params.public = false;
        }

        if (activeSubTab === 'workflow' && hasDraft !== '') {
          params.has_draft = hasDraft;
        }

        let response;
        if (type === 'published') {
          response = await userspaceApi.getUserBizyModels(userId, params);
        } else {
          response = await clientFetch('/x/v1/bizy_models/my_fork', {
            method: 'GET',
            param: params,
          });
        }

        if (!isComponentMounted.current) return;

        if (response?.data) {
          const newList = response.data.list || [];
          setModels(prev => (reset || page === 1 ? newList : [...prev, ...newList]));
          setHasMore(newList.length === 20);
          setCurrentPage(page);
        }
      } catch (error) {
        console.error('Failed to fetch models:', error);
      } finally {
        if (!silent) setLoading(false);
        loadingRef.current = false;
        if (isFirstLoad) setIsFirstLoad(false);
      }
    },
    [
      userId,
      keyword,
      sort,
      selectedBaseModels,
      selectedModelTypes,
      activeSubTab,
      publicStatus,
      hasDraft,
      type,
      isFirstLoad,
    ]
  );

  const fetchMcpServers = useCallback(
    async (page: number = 1, reset: boolean = false, silent: boolean = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (!silent) setLoading(true);

      try {
        const params: any = {
          current: page,
          page_size: 20,
          keyword: keyword.trim(),
          sort,
        };

        if (type === 'published') {
          if (publicStatus === 'public') params.public = true;
          else if (publicStatus === 'private') params.public = false;
        }

        let response;
        if (type === 'published') {
          response = await userspaceApi.getUserMcpServers(userId, params);
        } else {
          response = await clientFetch('/x/v1/mcp_servers/my_fork', {
            method: 'GET',
            param: params,
          });
        }

        if (!isComponentMounted.current) return;

        if (response?.data) {
          const newList = response.data.list || [];
          setMcpServers(prev => (reset || page === 1 ? newList : [...prev, ...newList]));
          setHasMore(newList.length === 20);
          setCurrentPage(page);
        }
      } catch (error) {
        console.error('Failed to fetch MCP servers:', error);
      } finally {
        if (!silent) setLoading(false);
        loadingRef.current = false;
        if (isFirstLoad) setIsFirstLoad(false);
      }
    },
    [userId, keyword, sort, publicStatus, type, isFirstLoad]
  );

  const fetchData = useCallback(
    async (page: number = 1, reset: boolean = false, silent: boolean = false) => {
      if (activeSubTab === 'creation') {
        await fetchCreations(page, reset, silent);
      } else if (activeSubTab === 'mcp') {
        await fetchMcpServers(page, reset, silent);
      } else {
        await fetchModels(page, reset, silent);
      }
    },
    [activeSubTab, fetchCreations, fetchMcpServers, fetchModels]
  );

  /**
   * 刷新单个作品的状态（用于编辑后局部刷新，避免抖动）
   */
  const refreshCreation = useCallback(async (id: number) => {
    try {
      const res = await creationsService.getCreationDetail(id);
      const data = res.data;
      if (data) {
        setCreations(prev => prev.map(item => (item.id === id ? data : item)));
      }
    } catch (error) {
      console.error('Failed to refresh single creation:', error);
    }
  }, []);

  return {
    creations,
    models,
    mcpServers,
    loading,
    hasMore,
    currentPage,
    isFirstLoad,
    fetchData,
    refreshCreation,
    setCurrentPage,
    setHasMore,
    setCreations,
    setModels,
    setMcpServers,
  };
}
