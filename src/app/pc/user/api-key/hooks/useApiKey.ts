'use client';

import { useState, useEffect, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { vConfirm } from '@/components/vConfirm';
import { ApiKey } from '../types';
import { showSuccessToast } from '@/utils/toast';

export const useApiKey = () => {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [editDialog, setEditDialog] = useState<{
    show: boolean;
    isEditing: boolean;
    data?: ApiKey;
  }>({
    show: false,
    isEditing: false,
  });
  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState({
    show: false,
    id: '',
    description: '',
  });
  const [visibleKeys, setVisibleKeys] = useState<{ [key: string]: boolean }>({});
  const pageSize = 10;

  // 获取API密钥列表
  const fetchApiKeys = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await clientFetch('/x/v1/api_key', {
        method: 'GET',
        param: {
          current: currentPage,
          page_size: pageSize,
        },
      });

      if (!response.data) {
        throw new Error(response.error?.message || '获取API密钥列表失败');
      }

      const data = response.data;
      const newList = data?.list || [];

      // 更健壮的总数获取
      const apiTotal =
        typeof data?.total === 'number'
          ? data.total
          : String(data?.total).match(/^\d+$/)
            ? Number(data.total)
            : typeof data?.total_count === 'number'
              ? data.total_count
              : typeof data?.count === 'number'
                ? data.count
                : 0;

      const newTotal = apiTotal || newList.length || 0;

      setApiKeys(newList);
      setTotalItems(newTotal);

      // 如果当前页为空且不是第一页且总数不为0，说明需要跳转到上一页
      if (newList.length === 0 && currentPage > 1 && newTotal > 0) {
        setCurrentPage((prev: number) => prev - 1);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage]);

  // 创建或更新API密钥
  const handleSaveApiKey = async (data: Partial<ApiKey>) => {
    if (isUpdating) return;

    setIsUpdating(true);
    try {
      const isEditing = !!data.id;
      const url = isEditing ? `/x/v1/api_key/${data.id}` : '/x/v1/api_key';

      const response = await clientFetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        body: data,
      });

      if (!response.data) {
        throw new Error(response.error?.message || `${isEditing ? '更新' : '创建'}API密钥失败`);
      }
      showSuccessToast(isEditing ? '更新成功' : '创建成功');

      fetchApiKeys();
      setEditDialog({ show: false, isEditing: false });
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  // 重置使用额度
  const resetQuota = async (id: string) => {
    const confirmed = await vConfirm('确定要将该API Key的已用额度归零吗？', {
      confirmText: '确定',
      cancelText: '取消',
    });
    if (!confirmed) return;

    try {
      const response = await clientFetch(`/x/v1/api_key/${id}/reset_quota`, {
        method: 'PUT',
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      showSuccessToast('重置成功');
      fetchApiKeys();
    } catch (err: any) {
      console.error(err);
    }
  };

  // 删除API密钥
  const deleteApiKey = async () => {
    if (isDeleting || !deleteConfirmDialog.id) return;

    setIsDeleting(true);
    try {
      await clientFetch(`/x/v1/api_key/${deleteConfirmDialog.id}`, {
        method: 'DELETE',
      });
      showSuccessToast('删除成功', 'API密钥已删除');

      if (apiKeys.length === 1 && currentPage > 1) {
        setCurrentPage((prev: number) => prev - 1);
      } else {
        fetchApiKeys();
      }
      setDeleteConfirmDialog({ show: false, id: '', description: '' });
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  // 复制密钥
  const copyApiKey = async (apiKey: string) => {
    try {
      await navigator.clipboard.writeText(apiKey);
      showSuccessToast('复制成功', 'API密钥已复制到剪贴板');
    } catch (err) {
      console.error(err);
    }
  };

  // 切换密钥可见性
  const toggleKeyVisibility = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setVisibleKeys(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // 获取单个API密钥详情
  const fetchApiKeyDetails = async (id: string) => {
    try {
      const response = await clientFetch(`/x/v1/api_key/${id}`, {
        method: 'GET',
      });
      if (response.error) {
        throw new Error(response.error.message);
      }
      return response.data;
    } catch (err: any) {
      console.error(err);
      return null;
    }
  };

  useEffect(() => {
    fetchApiKeys();
  }, [fetchApiKeys]);

  const pageCount = Math.ceil(totalItems / pageSize);

  return {
    apiKeys,
    isLoading,
    isUpdating,
    isDeleting,
    currentPage,
    setCurrentPage,
    totalItems,
    editDialog,
    setEditDialog,
    deleteConfirmDialog,
    setDeleteConfirmDialog,
    visibleKeys,
    pageCount,
    handleSaveApiKey,
    resetQuota,
    deleteApiKey,
    copyApiKey,
    toggleKeyVisibility,
    refresh: fetchApiKeys,
    fetchApiKeyDetails,
  };
};
