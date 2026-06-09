'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { usePageState } from '../../../store/usePageStore';
import ModelList from './components/ModelList';
import { PageCacheData } from './types';
import { clientFetch } from '@/utils/clientFetch';

export default function QuickStartContent({ title }: { title: string | React.ReactNode }) {
  const pathname = usePathname();
  const [modelTypes, setModelTypes] = useState<string[]>([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);
  const { pageStates, updatePageState, getCachedData, updatePageCache } = usePageState();

  // 类型断言转换，确保类型兼容
  const typedGetCachedData = (pageName: string) => getCachedData(pageName) as PageCacheData | null;
  const typedUpdatePageCache = (pageName: string, data: PageCacheData) =>
    updatePageCache(pageName, data);

  const getModelTypes = async () => {
    try {
      setIsLoadingTypes(true);
      const res = await clientFetch('/special/community/model_types');
      const types = res.data.map((e: any) => e.value);
      setModelTypes(types);
    } catch (error) {
      console.error('QuickStart页面获取模型类型失败:', error);
      // 设置默认的模型类型，确保组件能正常工作
      setModelTypes(['LoRA', 'Controlnet', 'Checkpoint', 'Workflow']);
    } finally {
      setIsLoadingTypes(false);
    }
  };

  // 路由变化监听
  useEffect(() => {
    // 路由变化时重新获取模型类型
    getModelTypes();
    return () => {};
  }, [pathname]);

  // 如果模型类型还在加载中，显示加载状态
  if (isLoadingTypes) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <ModelList
      pageName="official"
      title={title}
      mode="official"
      pageState={pageStates}
      updatePageState={updatePageState}
      getCachedData={typedGetCachedData}
      updatePageCache={typedUpdatePageCache}
      uploadButtonText="上传模型"
      searchPlaceholder="搜索内容..."
      modelTypes={modelTypes}
      defaultSelectedModelTypes={['Workflow']}
      onModelClick={modelId => window.open(`/community/models/official/${modelId}`, '_blank')}
    />
  );
}
