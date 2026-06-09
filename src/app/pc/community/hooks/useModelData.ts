import { useState, useRef, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { debounce } from '@/utils/utils';
import { Model } from '../types';

// 简化异步操作的辅助函数
const safeAwait = async <T>(promise: Promise<T>): Promise<[null, T] | [Error, null]> => {
  try {
    const data = await promise;
    return [null, data];
  } catch (error) {
    return [error as Error, null];
  }
};

interface UseModelDataProps {
  mode: string;
  modelTypes: string[];
  isComponentMounted: React.MutableRefObject<boolean>;
}

export function useModelData({ mode, modelTypes, isComponentMounted }: UseModelDataProps) {
  // 基础模型相关状态
  const [baseModels, setBaseModels] = useState<{ label: string; value: string }[]>([]);
  const baseModelsLoadedRef = useRef(false);

  // 预加载相关状态
  const preloadCache = useRef<Map<string, { data: Model[]; total: number; timestamp: number }>>(
    new Map()
  );
  const preloadingRef = useRef<Set<string>>(new Set());

  // 获取基础模型
  const fetchBaseModels = useCallback(async () => {
    if (baseModelsLoadedRef.current) return;

    const [error, res] = await safeAwait(clientFetch('/special/community/base_model_types'));

    if (error) {
      return;
    }

    setBaseModels(res.data);
    baseModelsLoadedRef.current = true;
  }, []);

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
      modelTypes: string[] = [],
      baseModelsList: string[] = [],
      sort: string = 'Recently',
      keyword: string = '',
      hasDraft?: string | boolean | null
    ) => {
      const nextPage = page + 1;
      const cacheKey = generateCacheKey(
        nextPage,
        modelTypes,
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
          model_types: modelTypes.length > 0 ? modelTypes : modelTypes,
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

  // 内部获取模型数据的函数（不使用防抖）
  const fetchModelsInternal = useCallback(
    async (
      page = 1,
      newModelTypes: string[] = [],
      baseModels: string[] = [],
      sort: string = 'Recently',
      keyword: string = '',
      hasDraft?: string | boolean | null
    ): Promise<{ models: Model[]; total: number; fromCache: boolean } | void> => {
      // 如果组件已卸载，不执行任何操作
      if (!isComponentMounted.current) return;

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
        return {
          models: cachedData.data,
          total: cachedData.total,
          fromCache: true,
        };
      }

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
          keyword: keyword,
          sort: sort,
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

      // 处理错误情况
      if (error) {
        throw error;
      }

      // 处理API响应
      const newModels = res?.data?.list || [];
      const totalCount = res?.data?.total || 0;

      return {
        models: newModels,
        total: totalCount,
        fromCache: false,
      };
    },
    [mode, modelTypes, generateCacheKey, isComponentMounted]
  );

  // 获取模型数据 - 使用防抖的版本（用于搜索等用户输入）
  const fetchModels = useCallback(debounce(fetchModelsInternal, 300), [fetchModelsInternal]);

  // 立即获取模型数据 - 不使用防抖的版本（用于初始加载）
  const fetchModelsImmediate = useCallback(fetchModelsInternal, [fetchModelsInternal]);

  // 清空预加载缓存
  const clearPreloadCache = useCallback(() => {
    preloadCache.current.clear();
    preloadingRef.current.clear();
  }, []);

  return {
    baseModels,
    fetchBaseModels,
    fetchModels,
    fetchModelsImmediate,
    preloadNextPage,
    clearPreloadCache,
  };
}
