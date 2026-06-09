'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { usePageState } from '../../../store/usePageStore';
import ModelList from './components/ModelList';
import { PageCacheData } from './types';
import { Button } from '@/components/ui/button';
import { clientFetch } from '@/utils/clientFetch';

export default function Mine() {
  const router = useRouter();
  const pathname = usePathname();
  const { pageStates, updatePageState, getCachedData, updatePageCache } = usePageState();

  // 状态管理
  const [modelTypes, setModelTypes] = useState<string[]>([
    'LoRA',
    'Controlnet',
    'Checkpoint',
    'Workflow',
  ]);
  const [defaultSelectedModelTypes, setDefaultSelectedModelTypes] = useState<string[]>([
    'LoRA',
    'Controlnet',
    'Checkpoint',
    'Workflow',
  ]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 类型断言转换，确保类型兼容
  const typedGetCachedData = (pageName: string) => getCachedData(pageName) as PageCacheData | null;
  const typedUpdatePageCache = (pageName: string, data: PageCacheData) =>
    updatePageCache(pageName, data);

  const [activeTab, setActiveTab] = useState('my');

  // 异步获取模型类型
  const getModelTypes = async () => {
    try {
      const response = await clientFetch('/special/community/model_types');
      if (response?.data) {
        // 从API响应中提取value字段，与PC版本保持一致
        const types = response.data.map((e: any) => e.value);
        setModelTypes([...types, 'Workflow']);
        setDefaultSelectedModelTypes([...types, 'Workflow']);
      }
    } catch (err) {
      console.error('Failed to fetch model types:', err);
      setError('加载模型类型失败');
      // 保持默认值
    } finally {
      setLoading(false);
    }
  };

  // 路由变化监听
  useEffect(() => {
    // 获取模型类型
    getModelTypes();

    // 只需监听路由变化，其余功能已移至ModelList组件
    return () => {};
  }, [pathname]);

  // 显示加载状态
  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  // 显示错误状态
  if (error) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="text-red-500 text-center">
          <p>{error}</p>
          <button
            onClick={() => {
              setError(null);
              setLoading(true);
              getModelTypes();
            }}
            className="mt-2 px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  function MyModelList(mode: string) {
    return (
      <ModelList
        pageName={mode}
        title={mode === 'my' ? '我发布的' : '我收藏的'}
        mode={mode}
        pageState={pageStates}
        updatePageState={updatePageState}
        getCachedData={typedGetCachedData}
        updatePageCache={typedUpdatePageCache}
        uploadButtonText="上传模型"
        searchPlaceholder="搜索"
        modelTypes={modelTypes}
        defaultSelectedModelTypes={defaultSelectedModelTypes}
        onModelClick={modelId => router.push(`/community/models/my/${modelId}?type=${mode}`)}
      />
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-col gap-4 flex-shrink-0">
        <div className="flex flex-row pl-2">
          <Button
            variant="secondary"
            className={`
              rounded-r-none
              rounded-l-md
              rounded-t-md
              ${activeTab === 'my' ? 'bg-slate-200/30 hover:bg-slate-200/40' : ''}
            `}
            onClick={() => setActiveTab('my')}
          >
            我发布的
          </Button>
          <Button
            variant="secondary"
            className={`
              rounded-r-md
              rounded-l-none
              rounded-t-md
              ${activeTab === 'my_fork' ? 'bg-slate-200/30 hover:bg-slate-200/40' : ''}
            `}
            onClick={() => setActiveTab('my_fork')}
          >
            我收藏的
          </Button>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        {activeTab === 'my' && MyModelList('my')}
        {activeTab === 'my_fork' && MyModelList('my_fork')}
      </div>
    </div>
  );
}
