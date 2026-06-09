'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { usePageState } from '../../../store/usePageStore';
import ModelList from './components/ModelList';
import { PageCacheData } from './types';
import { clientFetch } from '@/utils/clientFetch';

export default function WorkflowsContent({ title }: { title: string | React.ReactNode }) {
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
      // 工作流页面只显示Workflow类型，所以过滤一下
      const workflowTypes = types.filter((type: string) => type === 'Workflow');
      setModelTypes(workflowTypes.length > 0 ? workflowTypes : ['Workflow']);
    } catch (error) {
      console.error('Workflows页面获取模型类型失败:', error);
      // 设置默认的工作流类型，确保组件能正常工作
      setModelTypes(['Workflow']);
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
      pageName="workflows"
      title={title}
      mode="publicity"
      pageState={pageStates}
      updatePageState={updatePageState}
      getCachedData={typedGetCachedData}
      updatePageCache={typedUpdatePageCache}
      uploadButtonText="上传工作流"
      searchPlaceholder="搜索内容..."
      modelTypes={modelTypes}
      defaultSelectedModelTypes={modelTypes}
      onModelClick={modelId => window.open(`/community/models/publicity/${modelId}`, '_blank')}
    />
  );
}
