'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { usePageState } from '../../../store/usePageStore';
import ModelList from './components/ModelList';
import { PageCacheData } from './types';
import { Button } from '@/components/ui/button';
import { Package, Trash2, Eye, EyeClosed } from 'lucide-react';
import { clientFetch } from '@/utils/clientFetch';
import { vConfirm } from '@/components/vConfirm';
import { showErrorToast } from '@/utils/toast';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import VTooltip from '@/components/pc/models/vTooltip';

// 简化异步操作的辅助函数
const safeAwait = async <T,>(promise: Promise<T>): Promise<[null, T] | [Error, null]> => {
  try {
    const data = await promise;
    return [null, data];
  } catch (error) {
    return [error as Error, null];
  }
};

export default function Mine() {
  const pathname = usePathname();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [modelTypes, setModelTypes] = useState<string[]>([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);
  const { pageStates, updatePageState, getCachedData, updatePageCache } = usePageState();
  const router = useRouter();
  // 类型断言转换，确保类型兼容
  const typedGetCachedData = (pageName: string) => getCachedData(pageName) as PageCacheData | null;
  const typedUpdatePageCache = (pageName: string, data: PageCacheData) =>
    updatePageCache(pageName, data);

  const [activeTab, setActiveTab] = useState('my');

  // 批量操作相关状态
  const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());
  const [isSelectAll, setIsSelectAll] = useState(false);
  const [showBatch, setShowBatch] = useState(false);
  const [batchDeleteLoading, setBatchDeleteLoading] = useState(false);
  const [currentModels, setCurrentModels] = useState<any[]>([]); // 新增：存储当前显示的模型数据
  const isComponentMounted = useRef(true);

  // 处理单个模型选择
  const handleModelSelect = useCallback((modelId: string, checked: boolean) => {
    if (!isComponentMounted.current) return;
    setSelectedModels(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(modelId);
      } else {
        newSet.delete(modelId);
      }
      return newSet;
    });
  }, []);

  // 处理全选
  const handleSelectAll = useCallback((checked: boolean) => {
    if (!isComponentMounted.current) return;
    setIsSelectAll(checked);
    // 取消全选时清空选择
    if (!checked) {
      setSelectedModels(new Set());
    }
    // 全选时，通知ModelList组件处理全选逻辑
  }, []);

  // 处理全选所有模型
  const handleSelectAllModels = useCallback((modelIds: string[]) => {
    if (!isComponentMounted.current) return;
    setSelectedModels(new Set(modelIds));
  }, []);

  // 处理模型数据变化
  const handleModelsDataChange = useCallback((models: any[]) => {
    if (!isComponentMounted.current) return;
    setCurrentModels(models);
  }, []);

  // 重新加载数据
  const handleReload = useCallback(() => {
    if (!isComponentMounted.current) return;
    // 清空选择状态
    setSelectedModels(new Set());
    setIsSelectAll(false);
    // 发送消息给 ModelList 组件重新加载数据，只影响当前相关的页面
    window.postMessage(
      {
        type: 'reload',
        targetPages: ['my', 'my_fork'], // 只重新加载"我的"相关页面
      },
      '*'
    );
  }, []);

  // 通用批量操作函数
  const executeBatchOperation = useCallback(
    async (
      operationType: 'delete' | 'public' | 'private',
      confirmMessage: React.ReactNode,
      confirmText: string,
      apiEndpoint: string,
      method: 'DELETE' | 'PUT',
      body: any,
      errorMessage: string
    ) => {
      if (!isComponentMounted.current || selectedModels.size === 0) return;

      const res = await vConfirm(confirmMessage, {
        confirmText,
        cancelText: '取消',
        className: 'max-w-lg',
      });

      if (!res || !isComponentMounted.current) {
        return;
      }

      // 显示批量操作加载状态
      setBatchDeleteLoading(true);

      try {
        const [error, result] = await safeAwait(
          clientFetch(apiEndpoint, {
            method,
            body,
          })
        );

        if (error || !result) {
          console.error(errorMessage, error);
          return;
        }

        // 显示2秒loading动画
        setTimeout(() => {
          if (isComponentMounted.current) {
            if (result.data.err_cn_msg) {
              const errMsg = result.data.err_cn_msg.split('\n');
              const errMsgEle = errMsg.map((item: string) => <p key={item}>{item}</p>);
              showErrorToast(errMsgEle);
              // 清空选择状态
              setSelectedModels(new Set());
              setIsSelectAll(false);
            }
            // 重新加载数据而不是刷新整个页面
            handleReload();
            setShowBatch(false);
          }
        }, 2000);
      } catch (error) {
        console.error(errorMessage, error);
      } finally {
        // 2秒后关闭loading状态
        setTimeout(() => {
          if (isComponentMounted.current) {
            setBatchDeleteLoading(false);
          }
        }, 2000);
      }
    },
    [selectedModels]
  );

  // 批量删除
  const deleteInBatches = useCallback(async () => {
    await executeBatchOperation(
      'delete',
      <>
        确认删除选中的 {selectedModels.size} 个项目吗？
        <br />
        <br />
        <br />
        ⚠️ 所选项目删除后无法恢复
        <br />
        ⚠️ 删除模型后引用该模型的工作流和AI应用将无法正常运行。
      </>,
      '确认删除',
      '/x/v1/bizy_models/batch_delete',
      'DELETE',
      { ids: Array.from(selectedModels).map(id => parseInt(id)) },
      '批量删除失败:'
    );
  }, [selectedModels, executeBatchOperation]);

  // 批量公开
  const batchUpdatePublic = useCallback(async () => {
    // 从 model.id 转换为所有版本的 id
    const versionIds = Array.from(selectedModels).flatMap(modelId => {
      const model = currentModels.find(m => m.id === modelId);
      return model
        ? model.versions.map((version: any) => parseInt(version.id))
        : [parseInt(modelId)];
    });

    await executeBatchOperation(
      'public',
      `确认将选中的 ${selectedModels.size} 个项目设为公开吗？`,
      '确认公开',
      '/x/v1/bizy_models/versions/batch_update_public',
      'PUT',
      {
        ids: versionIds,
        public: true,
      },
      '批量公开失败:'
    );
  }, [selectedModels, currentModels, executeBatchOperation]);

  // 批量设为私有
  const batchUpdatePrivate = useCallback(async () => {
    // 从 model.id 转换为所有版本的 id
    const versionIds = Array.from(selectedModels).flatMap(modelId => {
      const model = currentModels.find(m => m.id === modelId);
      return model
        ? model.versions.map((version: any) => parseInt(version.id))
        : [parseInt(modelId)];
    });

    await executeBatchOperation(
      'private',
      `确认将选中的 ${selectedModels.size} 个项目设为私有吗？`,
      '确认设为私有',
      '/x/v1/bizy_models/versions/batch_update_public',
      'PUT',
      {
        ids: versionIds,
        public: false,
      },
      '批量设为私有失败:'
    );
  }, [selectedModels, currentModels, executeBatchOperation]);

  const getModelTypes = async () => {
    try {
      setIsLoadingTypes(true);
      const res = await clientFetch('/special/community/model_types');
      const types = res.data.map((e: any) => e.value);
      setModelTypes([...types, 'Application', 'Workflow']);
    } catch (error) {
      console.error('Mine页面获取模型类型失败:', error);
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

  // 组件挂载和卸载处理
  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
    };
  }, []);

  // 当activeTab发生变化时，重置批量操作相关状态
  useEffect(() => {
    setSelectedModels(new Set());
    setIsSelectAll(false);
    setShowBatch(false);
  }, [activeTab]);

  function MyModelList(mode: string) {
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
        pageName={mode}
        title={mode === 'my' ? '我发布的' : '我收藏的'}
        mode={mode}
        pageState={pageStates}
        updatePageState={updatePageState}
        getCachedData={typedGetCachedData}
        updatePageCache={typedUpdatePageCache}
        uploadButtonText="上传模型"
        searchPlaceholder="搜索内容..."
        modelTypes={modelTypes}
        defaultSelectedModelTypes={[]}
        // 批量操作相关props
        selectedModels={selectedModels}
        isSelectAll={isSelectAll}
        showBatch={showBatch}
        onModelSelect={handleModelSelect}
        onSelectAll={handleSelectAll}
        onSelectAllModels={handleSelectAllModels}
        onModelsDataChange={handleModelsDataChange}
        onReload={handleReload}
        onModelClick={(modelId, modelData: any) => {
          // 获取模型数据
          const model = modelData || {};
          // 如果是Application类型，跳转到comfy-ui页面
          if (model.type === 'Application') {
            // 使用应用ID跳转到应用详情页
            window.open(`/community/app/${modelId}`, '_blank');
            return;
          }

          // 默认行为：跳转到模型详情页
          window.open(`/community/models/my/${modelId}`, '_blank');
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between pr-4 mt-2 flex-shrink-0">
        <div className="flex border-b border-gray-700/50">
          <button
            onClick={() => setActiveTab('my')}
            className={`px-0 py-3 mr-8 text-base font-medium relative transition-colors duration-200 ${activeTab === 'my' ? 'text-white border-b-2' : 'text-gray-400 hover:text-gray-300'}`}
            style={activeTab === 'my' ? { borderBottomColor: '#6E29F6' } : {}}
          >
            我发布的
          </button>
          <button
            onClick={() => setActiveTab('my_fork')}
            className={`px-0 py-3 mr-8 text-base font-medium relative transition-colors duration-200 ${activeTab === 'my_fork' ? 'text-white border-b-2' : 'text-gray-400 hover:text-gray-300'}`}
            style={activeTab === 'my_fork' ? { borderBottomColor: '#6E29F6' } : {}}
          >
            我收藏的
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* 批量操作按钮组 */}

          {activeTab === 'my' && (
            <>
              <div className={cn('flex items-center gap-2', !showBatch && 'hidden')}>
                <Checkbox
                  id="selectAll"
                  checked={isSelectAll}
                  onCheckedChange={handleSelectAll}
                  className="w-5 h-5 data-[state=checked]:border-purple-600 data-[state=checked]:bg-purple-600 data-[state=checked]:text-white dark:data-[state=checked]:border-purple-700 dark:data-[state=checked]:bg-purple-700"
                />
                <Label htmlFor="selectAll" className="text-sm">
                  全选
                </Label>
                <span className="text-sm text-gray-400">已选择 {selectedModels.size || 0} 项</span>
                <VTooltip content="批量删除">
                  <Button
                    disabled={selectedModels.size === 0}
                    onClick={deleteInBatches}
                    variant="ghost"
                    size="icon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </VTooltip>
                <VTooltip content="批量公开">
                  <Button
                    disabled={selectedModels.size === 0}
                    onClick={batchUpdatePublic}
                    variant="ghost"
                    size="icon"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                </VTooltip>
                <VTooltip content="批量设为私有">
                  <Button
                    disabled={selectedModels.size === 0}
                    onClick={batchUpdatePrivate}
                    variant="ghost"
                    size="icon"
                  >
                    <EyeClosed className="w-4 h-4" />
                  </Button>
                </VTooltip>
              </div>
              <Button
                onClick={() => setShowBatch(!showBatch)}
                className="rounded-full text-white bg-[#6E29F6] hover:bg-[#5a21cc] px-6"
              >
                {showBatch ? '取消' : '管理'}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 批量操作加载状态 */}
      {batchDeleteLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
            <p className="text-white mt-4">批量操作中...</p>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0">
        {activeTab === 'my' && MyModelList('my')}
        {activeTab === 'my_fork' && MyModelList('my_fork')}
      </div>

      {showCreateDialog && (
        <div
          onClick={() => setShowCreateDialog(false)}
          className="w-screen h-screen flex justify-center items-center fixed top-0 left-0 z-50 bg-black/90"
        >
          <div className="w-96">
            <div className="flex justify-center items-center gap-4 mt-8">
              <div
                onClick={e => {
                  e.stopPropagation();
                  router.push('/publish/model');
                }}
                className="flex flex-col items-center gap-2 cursor-pointer hover:scale-105 transition-all duration-300 p-10 bg-blue-900/20 rounded-xl border border-slate-700"
              >
                <div className="w-24 h-24 bg-gradient-to-bl from-blue-800 to-blue-400 flex justify-center items-center rounded-xl">
                  <Package className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-sm font-bold">发布模型</h3>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
