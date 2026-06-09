'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { usePageState } from '../../../store/usePageStore';
import ModelList from './components/ModelList';
import { PageCacheData } from './types';
import { clientFetch } from '@/utils/clientFetch';
import { showErrorToast } from '@/utils/toast';

export default function AiApp() {
  const router = useRouter();
  const pathname = usePathname();
  const { pageStates, updatePageState, getCachedData, updatePageCache } = usePageState();

  const [modelTypes, setModelTypes] = useState<string[]>(['Application']);
  const [loading, setLoading] = useState(true);

  const typedGetCachedData = (pageName: string) => getCachedData(pageName) as PageCacheData | null;
  const typedUpdatePageCache = (pageName: string, data: PageCacheData) =>
    updatePageCache(pageName, data);

  const getModelTypes = async () => {
    try {
      const response = await clientFetch('/special/community/model_types');
      if (response?.data) {
        const types = response.data.map((e: any) => e.value);
        setModelTypes(types);
      }
    } catch (err) {
      console.error('Failed to fetch model types:', err);
      showErrorToast('模型类型加载失败，请稍后重试');
      setModelTypes(['Application']);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getModelTypes();
  }, [pathname]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <ModelList
      pageName="app"
      title="AI应用"
      mode="app"
      pageState={pageStates}
      updatePageState={updatePageState}
      getCachedData={typedGetCachedData}
      updatePageCache={typedUpdatePageCache}
      uploadButtonText="上传应用"
      searchPlaceholder="搜索AI应用"
      modelTypes={modelTypes}
      defaultSelectedModelTypes={['Application']}
      onModelClick={modelId => router.push(`/community/app/${modelId}`)}
    />
  );
}
