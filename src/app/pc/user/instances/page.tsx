'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { useUserStore } from '@/store/userStore';
import { ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';

interface ExclusiveInstance {
  id: number;
  name: string;
  types: string[];
  expired_at: string;
  created_at: string;
  backend_replicas: number;
}

export default function InstancesPage() {
  const [instances, setInstances] = useState<ExclusiveInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { metadata: userMetadata } = useUserStore();
  const pageSize = 20;

  const fetchInstances = useCallback(async () => {
    if (!userMetadata?.id) return;

    setLoading(true);
    setError(null);

    try {
      const response = await clientFetch(
        `/w/v1/comfy_backend_group/${userMetadata.id}/list?current=${currentPage}&page_size=${pageSize}`
      );

      const data = response?.data || response;
      const list = data?.list || [];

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

      const totalCount = apiTotal || list.length || 0;

      setInstances(list);
      setTotalPages(Math.ceil(totalCount / pageSize));
    } catch (err: any) {
      setError(err?.message || '获取专属实例列表失败');
      console.error('获取专属实例列表失败:', err);
    } finally {
      setLoading(false);
    }
  }, [userMetadata?.id, currentPage, pageSize]);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTypes = (types: string[]) => {
    const typeMap: Record<string, string> = {
      API: 'API',
      WEBAPP: 'AI应用',
      ONLINE_COMFYUI: '在线ComfyUI',
    };

    return types.map(type => typeMap[type] || type);
  };

  const isExpired = (dateString: string) => {
    const expireTime = new Date(dateString).getTime();
    return Number.isNaN(expireTime) ? false : expireTime < Date.now();
  };

  return (
    <div className="flex flex-col h-full bg-[#020617] p-5 overflow-hidden">
      <div className="bg-[#020617] rounded-xl border border-slate-800 flex flex-col h-full overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <h2 className="text-2xl font-bold text-white">专属实例</h2>

          <button
            className="px-6 h-11 text-sm font-medium rounded-lg bg-violet-600 hover:bg-violet-700 text-white transition-all shadow-lg shadow-violet-500/20 inline-flex items-center gap-2"
            onClick={() =>
              window.open(
                'https://siliconflow.feishu.cn/share/base/form/shrcnk0Rp7z2kOlu2NWjRPmBDxc',
                '_blank'
              )
            }
          >
            获取专属实例
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
        {loading ? (
          <div className="flex-1 flex justify-center items-center">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-600"></div>
          </div>
        ) : error ? (
          <div className="flex-1 flex justify-center items-center">
            <div className="text-center">
              <p className="text-red-400 text-lg mb-2">加载失败</p>
              <p className="text-slate-500 text-sm">{error}</p>
              <button
                onClick={fetchInstances}
                className="mt-4 px-4 py-2 text-sm text-violet-400 hover:text-violet-300 transition-colors"
              >
                点击重试
              </button>
            </div>
          </div>
        ) : instances.length === 0 ? (
          <div className="flex-1 flex justify-center items-center py-24">
            <div className="text-center max-w-md px-6 ">
              <div className="w-20 h-20 mx-auto mb-6 bg-slate-800/50 rounded-full flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-slate-500"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
              </div>
              <p className="text-xl text-white font-medium mb-8">您还没有专属实例</p>
              {/* <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                专属实例为您提供独占式算力环境，资源隔离，响应极速。
              </p> */}
              <a
                href="https://siliconflow.feishu.cn/share/base/form/shrcnk0Rp7z2kOlu2NWjRPmBDxc"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex  items-center text-violet-400 hover:text-violet-300 transition-all font-medium"
              >
                立即申请
                <ChevronRight className="w-4 h-4 ml-1" />
              </a>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 relative">
            {/* 表格 */}
            <div className="px-6 py-4 flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-hidden flex flex-col rounded-lg border border-slate-800">
                <div className="flex-1 overflow-y-auto min-h-0 scrollbar-custom">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-[#1e293b]">
                      <tr className="bg-[#1e293b] border-b border-slate-800">
                        <th className="px-6 h-10 text-sm font-medium text-slate-400">实例名称</th>
                        <th className="px-6 h-10 text-sm font-medium text-slate-400">ID</th>
                        <th className="px-6 h-10 text-sm font-medium text-slate-400">支持类型</th>
                        <th className="px-6 h-10 text-sm font-medium text-slate-400">副本数</th>
                        <th className="px-6 h-10 text-sm font-medium text-slate-400">创建时间</th>
                        <th className="px-6 h-10 text-sm font-medium text-slate-400">过期时间</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {instances.map(instance => {
                        const typeLabels = formatTypes(instance.types);
                        const expired = isExpired(instance.expired_at);
                        return (
                          <tr key={instance.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-6 py-2.5">
                              {expired ? (
                                <VTooltip content="已过期">
                                  <span className="text-slate-500 line-through cursor-help">
                                    {instance.name}
                                  </span>
                                </VTooltip>
                              ) : (
                                <span className="text-green-400 font-medium">{instance.name}</span>
                              )}
                            </td>
                            <td className="px-6 py-2.5 text-sm text-slate-500 font-mono">
                              {instance.id}
                            </td>
                            <td className="px-6 py-2.5">
                              <div className="flex flex-wrap gap-1.5">
                                {typeLabels.map((label, index) => (
                                  <span
                                    key={index}
                                    className="px-2 py-0.5 text-xs bg-blue-500/10 text-blue-400 rounded-md border border-blue-500/20"
                                  >
                                    {label}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-6 py-2.5 text-sm text-slate-300">
                              {instance.backend_replicas || 0}
                            </td>
                            <td className="px-6 py-2.5 text-sm text-slate-400">
                              {formatDate(instance.created_at)}
                            </td>
                            <td className="px-6 py-2.5 text-sm text-slate-400">
                              {formatDate(instance.expired_at)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 分页 */}
            <div className="flex items-center justify-center h-16 shrink-0">
              {totalPages > 1 && (
                <div className="flex items-center justify-center space-x-6">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <span className="text-white text-lg font-medium">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
