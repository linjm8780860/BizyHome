'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, Edit, Trash2, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VTooltip from '@/components/pc/models/vTooltip';
import { ApiKeyDialog } from './ApiKeyDialog';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { useApiKey } from './hooks/useApiKey';
import { OverflowTooltip } from '@/components/common/ui/OverflowTooltip';
import { maskApiKeySecret } from '@/utils/apiKeyMask';

// 限额渲染组件
const QuotaDisplay = ({ limitC, limitG }: { limitC?: number; limitG?: number }) => {
  const safeLimitC = limitC || 0;
  const safeLimitG = limitG || 0;

  // 金币被禁用的情况
  if (safeLimitC === -1) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-slate-400">
          <span>禁用金币</span>
        </div>
        {safeLimitG > 0 ? (
          <div className="flex items-center gap-1.5 text-slate-400">
            <img
              className="w-3.5 h-3.5 shrink-0"
              src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
              alt="Silver Coin"
            />
            <span className="font-mono">{safeLimitG}</span>
          </div>
        ) : (
          <span className="text-slate-400">银币不限额</span>
        )}
      </div>
    );
  }

  if (safeLimitC <= 0 && safeLimitG <= 0) return <span className="text-slate-400 ">不限额</span>;
  return (
    <div className="flex flex-col gap-1">
      {safeLimitC > 0 && (
        <div className="flex items-center gap-1.5 text-yellow-500/90">
          <img
            className="w-3.5 h-3.5 shrink-0"
            src="https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp"
            alt="Gold Coin"
          />
          <span className="font-mono">{safeLimitC}</span>
        </div>
      )}
      {safeLimitG > 0 && (
        <div className="flex items-center gap-1.5 text-slate-400">
          <img
            className="w-3.5 h-3.5 shrink-0"
            src="https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp"
            alt="Silver Coin"
          />
          <span className="font-mono">{safeLimitG}</span>
        </div>
      )}
    </div>
  );
};

// 已用额度渲染组件
const UsedDisplay = ({
  usedC,
  usedG,
  limitC,
  limitG,
}: {
  usedC?: number;
  usedG?: number;
  limitC?: number;
  limitG?: number;
}) => {
  const safeUsedC = usedC || 0;
  const safeUsedG = usedG || 0;
  const safeLimitC = limitC || 0;
  const safeLimitG = limitG || 0;

  const showGold = safeUsedC > 0 || safeLimitC > 0;
  const showSilver = safeUsedG > 0 || safeLimitG > 0;

  if (!showGold && !showSilver) return <span className="text-slate-400 ">不记录用量</span>;

  const getStatus = (used: number, limit: number) => {
    if (limit <= 0) return { color: 'text-slate-300', tooltip: '' };

    const isExceeded = used > limit;
    const isNearLimit = used > 0.75 * limit;

    if (isExceeded) {
      return { color: 'text-red-500', tooltip: '已用额度已超出限额，请您及时调整' };
    } else if (isNearLimit) {
      return { color: 'text-[#ff7745]', tooltip: '已用额度接近限额，请您及时调整' };
    }
    return { color: 'text-slate-300', tooltip: '' };
  };

  const goldStatus = getStatus(safeUsedC, safeLimitC);
  const silverStatus = getStatus(safeUsedG, safeLimitG);

  const renderItem = (
    value: number,
    icon: string,
    alt: string,
    status: { color: string; tooltip: string }
  ) => {
    const content = (
      <div className={`flex items-center gap-1.5 ${status.color}`}>
        <img className="w-3.5 h-3.5 shrink-0" src={icon} alt={alt} />
        <span className="font-mono">{value}</span>
      </div>
    );

    if (status.tooltip) {
      return (
        <VTooltip content={status.tooltip} key={alt}>
          {content}
        </VTooltip>
      );
    }
    return <React.Fragment key={alt}>{content}</React.Fragment>;
  };

  return (
    <div className="flex flex-col gap-1">
      {showGold &&
        renderItem(
          safeUsedC,
          'https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp',
          'Gold Coin',
          goldStatus
        )}
      {showSilver &&
        renderItem(
          safeUsedG,
          'https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp',
          'Silver Coin',
          silverStatus
        )}
    </div>
  );
};

export default function ApiKeyPage() {
  const {
    apiKeys,
    isLoading,
    isUpdating,
    isDeleting,
    currentPage,
    setCurrentPage,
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
    fetchApiKeyDetails,
  } = useApiKey();

  const [loadingId, setLoadingId] = React.useState<string | null>(null);

  const handleEdit = async (id: string) => {
    if (loadingId) return;
    setLoadingId(id);
    const data = await fetchApiKeyDetails(id);
    setLoadingId(null);
    if (data) {
      setEditDialog({ show: true, isEditing: true, data });
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#020617] p-5 overflow-hidden">
      <div className="bg-[#020617] rounded-xl border border-slate-800 flex flex-col h-full overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">API 密钥管理</h2>

          <Button
            onClick={() => setEditDialog({ show: true, isEditing: false })}
            disabled={isUpdating}
            className="bg-violet-600 hover:bg-violet-700 text-white px-5 h-9 rounded-lg font-medium transition-all shadow-lg shadow-violet-500/20"
          >
            <span className="mr-2 text-base">🔑</span>
            <span>{isUpdating ? '操作中...' : '新建 API 密钥'}</span>
          </Button>
        </div>
        <div className="px-4 py-5 flex-1 flex flex-col min-h-0 relative">
          <div className="flex-1 overflow-hidden flex flex-col rounded-lg border border-slate-800">
            <div className="flex-1 overflow-y-auto min-h-0 scrollbar-custom">
              <table className="w-full text-left table-fixed border-collapse">
                <thead className="sticky top-0 z-10 bg-[#1e293b]">
                  <tr className="bg-[#1e293b] border-b border-slate-800">
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 w-16">
                      <span className="sr-only">显示/隐藏</span>
                    </th>
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 w-[200px]">
                      密钥 (点击复制)
                    </th>
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 w-40">描述</th>
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 w-36">限额</th>
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 w-44">已用额度</th>
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 w-40">有效期</th>
                    <th className="h-10 px-4 text-sm font-medium text-slate-400 text-center w-[180px]">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="p-12 text-center">
                        <div className="flex justify-center items-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-violet-500"></div>
                        </div>
                      </td>
                    </tr>
                  ) : apiKeys.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-500">
                        暂无 API 密钥
                      </td>
                    </tr>
                  ) : (
                    apiKeys.map(key => {
                      const isExpired = key.expired_at && new Date(key.expired_at) < new Date();
                      return (
                        <tr
                          key={key.id}
                          className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <button
                              onClick={e => toggleKeyVisibility(key.id, e)}
                              className="flex items-center justify-center text-slate-500 hover:text-violet-400 transition-colors"
                            >
                              {visibleKeys[key.id] ? (
                                <svg
                                  className="w-5 h-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  className="w-5 h-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88L4.22 4.22m15.56 15.56l-1.428-1.428m0 0a9.96 9.96 0 01-5.173 1.631m5.173-1.631l-4.243-4.243m4.243 4.243l1.888 1.888A10.05 10.05 0 0021.543 12c-1.274-4.057-5.064-7-9.543-7a9.99 9.99 0 00-4.82 1.239L3.109 3.109"
                                  />
                                </svg>
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 overflow-hidden">
                            <div
                              onClick={() => copyApiKey(key.secret_key)}
                              className="font-mono text-xs text-slate-300 hover:text-violet-400 transition-colors cursor-pointer truncate"
                            >
                              {visibleKeys[key.id]
                                ? key.secret_key
                                : maskApiKeySecret(key.secret_key)}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-300 text-sm max-w-[150px]">
                            <OverflowTooltip content={key.description || '无描述'} />
                          </td>
                          <td className="py-2.5 px-4 text-sm">
                            <QuotaDisplay
                              limitC={key.quota_limit_charge_coin}
                              limitG={key.quota_limit_gift_coin}
                            />
                          </td>
                          <td className="py-2.5 px-4 text-sm">
                            <UsedDisplay
                              usedC={key.quota_used_charge_coin}
                              usedG={key.quota_used_gift_coin}
                              limitC={key.quota_limit_charge_coin}
                              limitG={key.quota_limit_gift_coin}
                            />
                          </td>
                          <td
                            className={`py-2.5 px-4 text-sm ${isExpired ? 'text-red-500' : 'text-slate-300'}`}
                          >
                            {key.expired_at ? (
                              isExpired ? (
                                <VTooltip content="API Key已过期">
                                  <span className="cursor-help underline decoration-dotted">
                                    {key.expired_at}
                                  </span>
                                </VTooltip>
                              ) : (
                                key.expired_at
                              )
                            ) : (
                              '永久有效'
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-3">
                              <VTooltip content="编辑">
                                <button
                                  onClick={() => handleEdit(key.id)}
                                  disabled={loadingId === key.id}
                                  className={`text-violet-400 hover:text-violet-300 transition-colors ${loadingId === key.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                  {loadingId === key.id ? (
                                    <div className="w-4 h-4 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <Edit className="w-4 h-4" />
                                  )}
                                </button>
                              </VTooltip>

                              {(key.quota_limit_charge_coin > 0 ||
                                key.quota_limit_gift_coin > 0) && (
                                <VTooltip content="重置额度">
                                  <button
                                    onClick={() => resetQuota(key.id)}
                                    className=" hover:text-white transition-colors"
                                  >
                                    <Eraser className="w-4 h-4" />
                                  </button>
                                </VTooltip>
                              )}

                              <VTooltip content="删除">
                                <button
                                  onClick={() =>
                                    setDeleteConfirmDialog({
                                      show: true,
                                      id: key.id,
                                      description: key.description,
                                    })
                                  }
                                  className="text-red-400 hover:text-red-300 transition-colors"
                                  disabled={isDeleting}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </VTooltip>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 分页 */}
          <div className="flex items-center justify-center h-16 shrink-0">
            {pageCount > 1 && (
              <div className="flex items-center space-x-6">
                <button
                  onClick={() => setCurrentPage((prev: number) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <span className="text-white text-lg font-medium">
                  {currentPage} / {pageCount}
                </span>
                <button
                  onClick={() => setCurrentPage((prev: number) => Math.min(pageCount, prev + 1))}
                  disabled={currentPage === pageCount}
                  className="text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 对话框 */}
      <ApiKeyDialog
        open={editDialog.show}
        onClose={() => setEditDialog({ show: false, isEditing: false })}
        onConfirm={handleSaveApiKey}
        initialData={editDialog.data}
        isEditing={editDialog.isEditing}
      />

      <DeleteConfirmDialog
        open={deleteConfirmDialog.show}
        onClose={() => setDeleteConfirmDialog({ show: false, id: '', description: '' })}
        onConfirm={deleteApiKey}
        description={deleteConfirmDialog.description}
      />
    </div>
  );
}
