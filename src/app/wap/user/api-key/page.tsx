'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { IconChevronLeft, IconCopy, IconPlus, IconEye, IconEyeOff } from '@tabler/icons-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ApiKey {
  id: string;
  description: string;
  secret_key: string;
}

export default function ApiKeyPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState({
    show: false,
    id: '',
    description: '',
  });
  const [description, setDescription] = useState('');
  const [showKeys, setShowKeys] = useState<{ [key: string]: boolean }>({});
  const pageSize = 10;

  // 获取API密钥列表
  const fetchApiKeys = useCallback(async () => {
    setIsLoading(true);
    const response = await clientFetch('/x/v1/api_key', {
      method: 'GET',
      param: {
        current: currentPage,
        page_size: pageSize,
      },
    });

    setIsLoading(false);

    const newList = response.data?.list || [];
    const newTotal = response.data?.total || 0;

    // 使用函数式更新来避免依赖showKeys
    setShowKeys(prevShowKeys => {
      const newShowKeys = { ...prevShowKeys };
      newList.forEach((key: ApiKey) => {
        if (!(key.id in newShowKeys)) {
          newShowKeys[key.id] = false;
        }
      });
      return newShowKeys;
    });

    setApiKeys(newList);
    setTotalItems(newTotal);

    // 如果当前页为空且不是第一页且总数不为0，说明需要跳转到上一页
    if (newList.length === 0 && currentPage > 1 && newTotal > 0) {
      setCurrentPage(prev => prev - 1);
    }
  }, [currentPage, pageSize, toast]);

  // 创建新API密钥
  const createApiKey = useCallback(async () => {
    if (isCreating) return;

    setIsCreating(true);
    const response = await clientFetch('/x/v1/api_key', {
      method: 'POST',
      body: {
        description: description || '未命名',
      },
    }).catch(() => ({
      success: false,
      error: { message: '网络错误，请稍后重试' },
    }));

    setIsCreating(false);
    setShowCreateDialog(false);
    setDescription('');

    if (!response.data) {
      toast({
        title: '创建失败',
        description: response.error?.message || '创建API密钥失败',
        variant: 'destructive',
      });
      return;
    }

    if (response.data) {
      // 复制密钥到剪贴板
      // await navigator.clipboard.writeText(response.data.key).catch(() => {
      //   toast({
      //     title: "复制失败",
      //     description: '无法复制密钥到剪贴板，请手动复制',
      //     variant: "destructive",
      //   });
      // });
      toast({
        title: '创建成功',
        description: 'API密钥已创建并复制到剪贴板',
      });

      // 创建成功后立即刷新列表以显示最新数据
      fetchApiKeys();
    }
  }, [description, fetchApiKeys, isCreating, toast]);

  // 处理删除API密钥点击事件 - 显示确认对话框
  const handleDeleteClick = useCallback((id: string, description: string) => {
    setDeleteConfirmDialog({
      show: true,
      id,
      description,
    });
  }, []);

  // 删除API密钥
  const deleteApiKey = useCallback(async () => {
    if (isDeleting || !deleteConfirmDialog.id) return;

    setIsDeleting(true);
    await clientFetch(`/x/v1/api_key/${deleteConfirmDialog.id}`, {
      method: 'DELETE',
    });

    setIsDeleting(false);
    setDeleteConfirmDialog({ show: false, id: '', description: '' });

    toast({
      title: '删除成功',
      description: 'API密钥已删除',
      className: 'bg-green-500/60 text-white border-green-600',
      duration: 100,
    });

    // 检查当前页的API密钥数量
    if (apiKeys.length === 1 && currentPage > 1) {
      // 如果当前页只有一个密钥（删除后会为空）且不是第一页，则返回上一页
      setCurrentPage(prev => prev - 1);
    } else {
      // 否则在当前页刷新
      fetchApiKeys();
    }
  }, [apiKeys.length, currentPage, deleteConfirmDialog.id, fetchApiKeys, isDeleting, toast]);

  // 复制密钥
  const copyApiKey = useCallback(
    async (apiKey: string) => {
      await navigator.clipboard
        .writeText(`${apiKey}`)
        .then(() => {
          toast({
            title: '复制成功',
            description: 'API密钥已复制到剪贴板',
            duration: 1000,
            className: 'bg-green-500/60 text-white border-green-600',
          });
        })
        .catch(() => {
          toast({
            title: '复制失败',
            description: '无法复制到剪贴板',
            variant: 'destructive',
          });
        });
    },
    [toast]
  );

  // 切换密钥显示/隐藏
  const toggleShowKey = useCallback((id: string) => {
    setShowKeys(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  // 组件加载时获取列表
  useEffect(() => {
    fetchApiKeys();
  }, [fetchApiKeys]);

  return (
    <div className="bg-[#020617] min-h-screen text-white pb-16">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-[#020617] z-10 border-b border-gray-800">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <h1 className="ml-4 text-lg font-medium">API密钥管理</h1>
      </div>

      <div className="mt-16 px-4">
        {/* 创建按钮 */}
        <div className="mb-6">
          <Button
            onClick={() => setShowCreateDialog(true)}
            disabled={isCreating}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center"
          >
            <IconPlus size={18} className="mr-2" />
            {isCreating ? '创建中...' : '新建 API 密钥'}
          </Button>
        </div>

        {/* API密钥列表 */}
        {isLoading ? (
          <div className="flex justify-center items-center h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[200px] text-gray-400">
            <p>暂无API密钥</p>
          </div>
        ) : (
          <div className="space-y-4">
            {apiKeys.map(key => (
              <div key={key.id} className="bg-[#1e293b] p-4 rounded-lg">
                <div className="flex justify-between items-start mb-3">
                  <div className="text-sm font-medium">{key.description || '无描述'}</div>
                  <button
                    onClick={() => handleDeleteClick(key.id, key.description)}
                    className="text-red-400 text-sm"
                    disabled={isDeleting}
                  >
                    删除
                  </button>
                </div>

                <div className="flex items-center justify-between mb-2">
                  <div className="font-mono text-xs text-gray-300 truncate flex-1 pr-2">
                    {showKeys[key.id]
                      ? `${key.secret_key}`
                      : `${String(key.secret_key).substring(0, 4)}${'*'.repeat(20)}${String(key.secret_key).slice(-4)}`}
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => toggleShowKey(key.id)}
                      className="p-1 rounded hover:bg-slate-700"
                    >
                      {showKeys[key.id] ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </button>
                    <button
                      onClick={() => copyApiKey(key.secret_key)}
                      className="p-1 rounded hover:bg-slate-700"
                      title="复制密钥"
                    >
                      <IconCopy size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 分页控制 */}
        {totalItems > 0 && Math.ceil(totalItems / pageSize) > 1 && (
          <div className="flex justify-center mt-6">
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
                disabled={currentPage === 1}
                className="h-8 px-2"
              >
                上一页
              </Button>

              <div className="flex items-center px-2 text-sm">
                {currentPage} / {Math.ceil(totalItems / pageSize)}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage * pageSize >= totalItems}
                className="h-8 px-2"
              >
                下一页
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 创建API密钥对话框 */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="bg-[#1e293b] p-5 rounded-lg text-white w-[90%] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">新建API密钥</DialogTitle>
          </DialogHeader>

          <div className=" mt-2">
            <label className="block text-sm text-gray-300 mb-2">密钥描述（选填）</label>
            <Input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="例如：个人项目、测试用途等"
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <DialogFooter className=" flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button
              onClick={createApiKey}
              disabled={isCreating}
              className="bg-violet-600 mt-2 hover:bg-violet-700 w-full sm:w-auto"
            >
              {isCreating ? '创建中...' : '确定'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setShowCreateDialog(false);
                setDescription('');
              }}
              className="border mt-1 border-slate-700 w-full sm:w-auto"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog
        open={deleteConfirmDialog.show}
        onOpenChange={open =>
          !open && setDeleteConfirmDialog({ show: false, id: '', description: '' })
        }
      >
        <DialogContent className="bg-[#1e293b] p-5 rounded-lg text-white w-[90%] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">确认删除</DialogTitle>
            <DialogDescription className="text-gray-300">
              您确定要删除此API密钥&quot;{deleteConfirmDialog.description || '无描述'}
              &quot;吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button
              variant="ghost"
              onClick={() => setDeleteConfirmDialog({ show: false, id: '', description: '' })}
              className="border border-slate-700 w-full sm:w-auto"
            >
              取消
            </Button>
            <Button
              onClick={deleteApiKey}
              disabled={isDeleting}
              className="bg-red-500 hover:bg-red-600 w-full sm:w-auto"
            >
              {isDeleting ? '删除中...' : '删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
