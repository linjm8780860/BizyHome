'use client';

import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import CustomImage from '@/components/pc/models/customImage';
import { debounce } from '@/utils/utils';
import VTooltip from '@/components/pc/models/vTooltip';
import { formatCoinAmount } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useUserStore } from '@/store/userStore';
import NoMoreData from '@/components/common/NoMoreData';

import iconUsedCount from '@/assets/images/icon-used-count.svg';
import iconForkedCount from '@/assets/images/icon-forked-count.svg';
import iconLikedCount from '@/assets/images/icon-liked-count.svg';

import modelFilter from '@/assets/images/model-filter.svg';
import sortFilter from '@/assets/images/sort-filter.svg';
import downloadIcon from '@/assets/images/icon-model-download.svg';

import { Model, PageCacheData, PageState } from '../types';

interface ModelListProps {
  pageName: string; // 页面名称，用于缓存
  title: string; // 页面标题
  mode: string; // API 请求模式: 'official', 'publicity', 'my' 等
  pageState: PageState; // 页面状态
  updatePageState: (pageName: string, state: any) => void; // 更新页面状态方法
  getCachedData: (pageName: string) => PageCacheData | null; // 获取缓存数据方法
  updatePageCache: (pageName: string, data: PageCacheData) => void; // 更新缓存数据方法
  uploadButtonText?: string; // 上传按钮文字
  searchPlaceholder?: string; // 搜索框占位文字
  modelTypes?: string[]; // 模型类型过滤
  onModelClick?: (modelId: string) => void; // 模型点击回调
  defaultSelectedModelTypes?: string[]; // 默认选中的模型类型
  defaultSelectedBaseModels?: string[]; // 默认选中的基础模型
}

// 通用的错误处理函数
const handleApiError = (
  error: any,
  componentMounted: boolean,
  errorSetter: (msg: string | null) => void
) => {
  console.error('API请求失败:', error);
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
  searchPlaceholder = '搜索',
  modelTypes = [],
  onModelClick,
  defaultSelectedModelTypes = [],
  defaultSelectedBaseModels = [],
}: ModelListProps) {
  const router = useRouter();

  // 从缓存或初始状态获取数据
  const cachedData = getCachedData(pageName);
  const initialPage = cachedData?.currentPage || pageState?.[pageName]?.currentPage || 1;

  const [models, setModels] = useState<Model[]>(cachedData?.models || []);
  const [loading, setLoading] = useState(!cachedData);
  const [pageLoading, setPageLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState(cachedData?.keyword || '');
  const [sort, setSort] = useState(cachedData?.sort || 'Recently');
  const [baseModel] = useState(cachedData?.baseModel || '');
  const [selectedModelTypes, setSelectedModelTypes] = useState<string[]>(
    cachedData?.selectedModelTypes || defaultSelectedModelTypes
  );
  const [selectedBaseModels, setSelectedBaseModels] = useState<string[]>(
    cachedData?.selectedBaseModels || defaultSelectedBaseModels
  );
  const [baseModels, setBaseModels] = useState<{ label: string; value: string }[]>([]);
  const [sortPopoverOpen, setSortPopoverOpen] = useState(false);
  const [modelFilterPopoverOpen, setModelFilterPopoverOpen] = useState(false);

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
  const [isFocused, setIsFocused] = useState(false);
  const { fetchDictData, dictData } = useUserStore();

  // 关闭所有弹窗的函数
  const closeAllPopovers = useCallback(() => {
    setSortPopoverOpen(false);
    setModelFilterPopoverOpen(false);
  }, []);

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
            });
          }

          lastSaveTimeRef.current = Date.now();
        }
      }, 200),
    [
      pageName,
      currentPage,
      keyword,
      sort,
      baseModel,
      updatePageState,
      selectedModelTypes,
      selectedBaseModels,
      models,
      hasMore,
      updatePageCache,
    ]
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
          // 不是针对当前页面的重载消息，忽略
          return;
        }

        console.log(`🔄 收到reload消息，重置页面: ${pageName}`);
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

    // 返回清理函数
    return () => {
      // 标记组件为已卸载，阻止任何后续的异步更新
      isComponentMounted.current = false;

      // 移除事件监听器
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('beforeunload', handleBeforeUnload);

      const currentContainer = containerRef.current;

      // 只在有容器引用时执行
      if (currentContainer) {
        const currentScrollPosition = currentContainer.scrollTop;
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
      console.error('获取基础模型列表失败:', error);
      return;
    }

    setBaseModels(res.data);
    baseModelsLoadedRef.current = true;
  };

  // 获取模型数据，保持非防抖版本，避免移动端闭包时序问题
  const fetchModels = useCallback(
    async (
      page = 1,
      modelTypes: string[] = [],
      baseModels: string[] = [],
      sort: string = 'Recently',
      keyword: string = ''
    ) => {
      // 如果组件已卸载，不执行任何操作
      if (!isComponentMounted.current) return;

      // 更新记录和状态
      lastLoadedPageRef.current = page;
      loadingRef.current = true;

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
          model_types: modelTypes,
          base_models: baseModels,
        };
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
        setModels([]);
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
          setModels(newModels);
          totalLoaded = newModels.length;
        } else {
          // 使用函数式更新，安全地获取最新值，避免依赖 models
          setModels(prevModels => {
            const combinedModels = [...prevModels, ...newModels];
            totalLoaded = combinedModels.length;
            return combinedModels;
          });
        }

        const newHasMore = totalLoaded < totalCount;
        setHasMore(newHasMore);

        // 异步保存缓存，避免渲染期间更新状态
        setTimeout(() => {
          if (isComponentMounted.current) {
            const updatedModels = page === 1 ? newModels : [...models, ...newModels];

            updatePageCache(pageName, {
              models: updatedModels,
              hasMore: newHasMore,
              currentPage: page,
              keyword: currentKeyword,
              sort: currentSort,
              baseModel: currentBaseModel,
            });
          }
        }, 0);
      } catch (e) {
        console.error('更新状态时出错:', e);
      } finally {
        // 重置加载状态
        resetLoadingState();
      }
    },
    [mode, pageName, baseModel, models, updatePageCache]
  );

  const debouncedFetchModels = useMemo(() => debounce(fetchModels, 300), [fetchModels]);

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
          restoreScroll(); // 立即尝试
          setTimeout(restoreScroll, 50);
          setTimeout(restoreScroll, 150);
          setTimeout(restoreScroll, 300);
          setTimeout(restoreScroll, 500);
        }
        return; // 有缓存不重新加载
      }

      // 无缓存，恢复保存的页码和滚动位置
      const savedState = pageState[pageName];
      if (savedState) {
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

      // 使用本地变量而不是状态来读取页码，避免重复触发
      const pageToLoad = savedState?.currentPage || 1;

      // 延迟加载数据，确保不在渲染周期内
      setTimeout(() => {
        if (isComponentMounted.current) {
          // 使用默认选中的模型类型和基础模型
          fetchModels(pageToLoad, selectedModelTypes, selectedBaseModels, sort, keyword);
        }
      }, 100);
    };

    // 执行初始化
    initializeModelList();

    // 获取字典数据
    getDictData();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        onModelClick(modelId);
      } else {
        router.push(`/community/models/${modelType}/${modelId}`);
      }
    }, 50);
  };

  const handleModelTypeClick = useCallback(
    (modelType: string) => {
      let newSelectedTypes: string[];

      if (selectedModelTypes.includes(modelType)) {
        // 如果已选中，则移除
        newSelectedTypes = selectedModelTypes.filter(type => type !== modelType);
      } else {
        // 如果未选中，则添加
        newSelectedTypes = [...selectedModelTypes, modelType];
      }

      setSelectedModelTypes(newSelectedTypes);

      // 重置页面状态并请求数据
      setCurrentPage(1);
      fetchModels(1, newSelectedTypes, selectedBaseModels, sort, keyword);

      // 不自动关闭筛选Popover，因为用户可能需要选择多个选项
    },
    [selectedModelTypes, selectedBaseModels, sort, keyword, fetchModels]
  );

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

      // 重置页面状态并请求数据
      setCurrentPage(1);
      fetchModels(1, selectedModelTypes, newSelectedBaseModels, sort, keyword);

      // 不自动关闭筛选Popover，因为用户可能需要选择多个选项
    },
    [selectedModelTypes, selectedBaseModels, sort, keyword, fetchModels]
  );

  // 获取字典数据
  const getDictData = async () => {
    await fetchDictData();
  };

  const tagname = (tagId: string) => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    return tag?.label || tagId;
  };

  // 修改搜索框的onChange
  const handleKeywordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newKeyword = e.target.value;
      setKeyword(newKeyword);
      // 使用新的值直接更新状态和发送请求
      setCurrentPage(1);
      // setModels([]);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
      setHasMore(true);
      updatePageState(pageName, {
        currentPage: 1,
        keyword: newKeyword,
        sort,
        baseModel,
      });
      debouncedFetchModels(1, selectedModelTypes, selectedBaseModels, sort, newKeyword);
    },
    [
      pageName,
      sort,
      baseModel,
      selectedModelTypes,
      selectedBaseModels,
      updatePageState,
      debouncedFetchModels,
    ]
  );

  // 修改排序的onChange
  const handleSortChange = useCallback(
    (newSort: string) => {
      setSort(newSort);
      // 使用新的值直接更新状态和发送请求
      setCurrentPage(1);
      // setModels([]);
      setHasMore(true);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
      updatePageState(pageName, {
        currentPage: 1,
        keyword,
        sort: newSort,
        baseModel,
      });
      fetchModels(1, selectedModelTypes, selectedBaseModels, newSort, keyword);

      // 关闭Popover
      closeAllPopovers();
    },
    [
      pageName,
      keyword,
      baseModel,
      selectedModelTypes,
      selectedBaseModels,
      closeAllPopovers,
      updatePageState,
      fetchModels,
    ]
  );

  if (loading && models.length === 0) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error) {
    return <div className="p-4 text-red-500">{error}</div>;
  }

  return (
    <div className="p-4 pt-0 h-full box-border flex flex-col overflow-hidden relative">
      {pageLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
            <p className="text-white mt-4">加载中...</p>
          </div>
        </div>
      )}

      <h3 className="font-bold text-xl">{title}</h3>
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1">
          <Input
            type="text"
            placeholder={searchPlaceholder}
            className={`p-4 bg-[#2A2A2A] text-base text-white rounded-full transition-all duration-300 ${isFocused ? 'w-full' : 'w-[160px]'}`}
            value={keyword}
            onChange={handleKeywordChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Popover open={sortPopoverOpen} onOpenChange={setSortPopoverOpen}>
            <PopoverTrigger asChild>
              <Button className="bg-[#2A2A2A] rounded-lg hover:bg-[#3A3A3A]">
                <Image src={sortFilter} alt="sortFilter" width={20} height={20} />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-36">
              <div
                className={`p-1 px-4 rounded ${sort === 'Recently' ? 'bg-[#6D28D9]' : ''}`}
                onClick={() => handleSortChange('Recently')}
              >
                最近
              </div>
              <div
                className={`p-1 px-4 rounded ${sort === 'Most Used' ? 'bg-[#6D28D9]' : ''}`}
                onClick={() => handleSortChange('Most Used')}
              >
                最多使用
              </div>
              <div
                className={`p-1 px-4 rounded ${sort === 'Most Forked' ? 'bg-[#6D28D9]' : ''}`}
                onClick={() => handleSortChange('Most Forked')}
              >
                最多收藏
              </div>
              {(pageName === 'official' || pageName === 'workflows') && (
                <div
                  className={`p-1 px-4 rounded ${sort === 'Most Downloaded' ? 'bg-[#6D28D9]' : ''}`}
                  onClick={() => handleSortChange('Most Downloaded')}
                >
                  最多下载
                </div>
              )}
              <div
                className={`p-1 px-4 rounded ${sort === 'Most Liked' ? 'bg-[#6D28D9]' : ''}`}
                onClick={() => handleSortChange('Most Liked')}
              >
                最多点赞
              </div>
            </PopoverContent>
          </Popover>

          <Popover open={modelFilterPopoverOpen} onOpenChange={setModelFilterPopoverOpen}>
            <PopoverTrigger asChild>
              <Button className="bg-[#2A2A2A] rounded-lg hover:bg-[#3A3A3A]">
                <Image src={modelFilter} alt="sortFilter" width={20} height={20} />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-[17.5rem] text-xs"
              onPointerDownOutside={e => e.preventDefault()}
            >
              {(pageName === 'models' || pageName === 'my') && (
                <>
                  <div className="text-sm font-bold mb-2">模型类型</div>
                  <div className="flex gap-1 flex-wrap">
                    {modelTypes.map((modelType, i) => (
                      <div
                        key={i}
                        className={`px-2 py-1 cursor-pointer ${selectedModelTypes.includes(modelType) ? 'bg-[#6D28D9]' : 'hover:bg-[#3A3A3A]'}`}
                        onClick={() => handleModelTypeClick(modelType)}
                      >
                        {modelType}
                      </div>
                    ))}
                  </div>
                </>
              )}
              <div className="text-sm font-bold my-4">基础模型</div>
              <div className="flex gap-1 flex-wrap">
                {baseModels.map((baseModel, i) => (
                  <div
                    key={i}
                    className={`px-2 py-1 cursor-pointer ${selectedBaseModels.includes(baseModel.value) ? 'bg-[#6D28D9]' : 'hover:bg-[#3A3A3A]'}`}
                    onClick={() => handleBaseModelChange(baseModel.value)}
                  >
                    {baseModel.label}
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto scrollbar-custom mt-4"
        onScroll={e => {
          // 保存状态
          debouncedSaveStateToCache();
          // 滚动加载逻辑
          const container = e.currentTarget;
          const { scrollTop, scrollHeight, clientHeight } = container;

          if (
            !loadingRef.current &&
            !loading &&
            !pageLoading &&
            hasMore &&
            isComponentMounted.current
          ) {
            // 放宽触发条件，距离底部300px就开始加载
            if (scrollHeight - scrollTop - clientHeight <= 300) {
              // 检查最近一次加载的页码是否与当前页码相同
              if (lastLoadedPageRef.current === currentPage) {
                // 计算下一页页码
                const nextPage = currentPage + 1;

                // 先设置加载标志，防止重复触发
                loadingRef.current = true;

                // 更新状态并加载下一页
                setCurrentPage(nextPage);
                updatePageState(pageName, {
                  currentPage: nextPage,
                  scrollPosition: scrollTop, // 同时更新滚动位置
                });
                lastLoadedPageRef.current = nextPage;
                debouncedFetchModels(
                  nextPage,
                  selectedModelTypes,
                  selectedBaseModels,
                  sort,
                  keyword
                );
              }
            }
          }
        }}
      >
        {models.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center h-full">
            <p className="text-gray-400 mb-4">没有找到相关内容</p>
          </div>
        ) : (
          <div
            className="grid gap-4"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(2, minmax(0, 1fr))`,
              gap: '1rem',
            }}
          >
            {models.map((model: any, i) => (
              <div
                key={i}
                data-model-item
                className="bg-[#2A2A2A] rounded-lg overflow-hidden cursor-pointer hover:bg-[#3A3A3A] transition-colors"
                onClick={() => handleModelClick(model.id)}
              >
                <div className="relative h-[320px] overflow-hidden">
                  <CustomImage
                    picUrl={model.versions[0].cover_urls}
                    alt={model.name}
                    width={240}
                    height={320}
                    className="object-cover w-full h-full"
                  />
                  <div className="absolute left-2 top-3 flex items-center justify-start z-10 text-white font-inter text-base font-bold bg-[#25252566]  px-2 py-1 rounded">
                    {model.type}
                  </div>
                  <div className="p-4 absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent">
                    <VTooltip content={model.name}>
                      <h3 className="text-white mb-2 truncate w-full">
                        {model.tags && (
                          <span className="text-xs text-white bg-[#c60003] px-1 inline-block rounded">
                            {tagname(model.tags[0])}
                          </span>
                        )}
                        <span className="ml-2">{model.name}</span>
                      </h3>
                    </VTooltip>
                    <div className="flex gap-3 text-sm text-gray-400">
                      {model.type === 'Workflow' ? (
                        <span className="flex items-center gap-2">
                          <Image src={downloadIcon} alt="used" width={16} height={16} />
                          {formatCoinAmount(model.counter?.downloaded_count || 0)}
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Image src={iconUsedCount} alt="used" width={16} height={16} />
                          {formatCoinAmount(model.counter?.used_count || 0)}
                        </span>
                      )}
                      <span className="flex items-center gap-2">
                        <Image src={iconForkedCount} alt="forked" width={16} height={16} />
                        {formatCoinAmount(model.counter?.forked_count || 0)}
                      </span>
                      <span className="flex items-center gap-2">
                        <Image src={iconLikedCount} alt="liked" width={16} height={16} />
                        {formatCoinAmount(model.counter?.liked_count || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {loading && <div className="text-center py-4 text-gray-400">加载中...</div>}
        {!hasMore && models.length > 0 && <NoMoreData />}
      </div>
    </div>
  );
}
