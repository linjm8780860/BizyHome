import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { X, Folder as FolderIcon } from 'lucide-react';
import { ComfyFolder } from '@/types/workbench';
import { fetchFolderList } from '@/services/workbenchService';
import { useSimpleVirtualList } from '@/app/pc/community/hooks/useSimpleVirtualList';
import { safeAwait } from '@/utils/utils';
import { showErrorToast } from '@/utils/toast';
import FolderCard from './FolderCard';

interface MoveToFolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (targetFolderId: number) => Promise<void>;
  currentFolderId?: number;
}

const PAGE_SIZE = 40;

export default function MoveToFolderDialog({
  isOpen,
  onClose,
  onConfirm,
  currentFolderId = 0,
}: MoveToFolderDialogProps) {
  const [folders, setFolders] = useState<ComfyFolder[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const loadInFlightRef = useRef(false);

  // Fetch folders page-by-page; ref serializes requests so open effect need not depend on loading.
  const loadFolders = useCallback(
    async (pageNum: number, isReplace = false) => {
      if (loadInFlightRef.current) return;
      loadInFlightRef.current = true;
      setLoading(true);
      try {
        const [err, res] = await safeAwait(fetchFolderList(0, pageNum, PAGE_SIZE));

        if (err || !res) {
          showErrorToast('获取文件夹列表失败');
          return;
        }

        const list = res.data?.list || [];

        // Filter out the current folder so a folder cannot be moved into itself
        const filteredList = list.filter(f => f.id !== currentFolderId);

        setFolders(prev => (isReplace ? filteredList : [...prev, ...filteredList]));
        setHasMore(list.length === PAGE_SIZE);
        setPage(pageNum);
      } finally {
        loadInFlightRef.current = false;
        setLoading(false);
      }
    },
    [currentFolderId]
  );

  // Reset and load first page on open
  useEffect(() => {
    if (isOpen) {
      setFolders([]);
      setPage(1);
      setHasMore(true);
      setSelectedFolderId(null);
      loadFolders(1, true);
    }
  }, [isOpen, currentFolderId, loadFolders]);

  const virtualState = useSimpleVirtualList({
    items: folders,
    containerRef,
    itemHeight: 122,
    cols: 2,
    overscan: 4,
    scrollThrottleMs: 16,
  });

  const { handleScroll: virtualHandleScroll } = virtualState;

  // 合并虚拟滚动追踪与触底检测，使用更可靠的同步滚动距离计算
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      virtualHandleScroll(e);

      const target = e.currentTarget;
      const threshold = 180; // 距离底部 180px 时触发加载
      const isNearBottom =
        target.scrollTop + target.clientHeight >= target.scrollHeight - threshold;

      if (isNearBottom && !loading && hasMore && !loadInFlightRef.current) {
        loadFolders(page + 1, false);
      }
    },
    [virtualHandleScroll, loading, hasMore, page, loadFolders]
  );

  // 在 DOM 元素上原生注册滚动监听，绕过 React 合成事件延迟以实现最高性能
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isOpen) return;

    const onScroll = () => {
      handleScroll({
        currentTarget: el,
      } as unknown as React.UIEvent<HTMLDivElement>);
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [isOpen, handleScroll]);

  const handleConfirm = async () => {
    if (selectedFolderId === null) return;
    setIsSubmitting(true);
    try {
      await onConfirm(selectedFolderId);
      onClose();
    } catch {
      showErrorToast('移动失败，请稍后重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-[601px] bg-[rgba(15,23,42,1)] rounded-[16px] overflow-hidden flex flex-col p-[32px] gap-[24px]">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-[20px] font-semibold text-[rgba(241,245,249,1)] font-['Poppins']">
            移动到
          </h2>
          <button
            onClick={onClose}
            className="text-[rgba(148,163,184,1)] hover:text-white transition-colors"
          >
            <X className="w-[20px] h-[20px]" />
          </button>
        </div>

        {/* Scroll Container with Infinite Virtual List */}
        <div
          ref={containerRef}
          className="w-full h-[min(488px,calc(100vh-280px))] overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-500/35 [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/55"
          style={{ position: 'relative' }}
        >
          {folders.length === 0 && !loading ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-sm">
              <FolderIcon className="w-12 h-12 mb-2 opacity-30" />
              暂无可选目录
            </div>
          ) : (
            <div
              style={{
                height: `${virtualState.totalHeight}px`,
                position: 'relative',
                width: '100%',
              }}
            >
              <div
                className="grid grid-cols-2 gap-[12px]"
                style={{
                  transform: `translateY(${virtualState.offsetY}px)`,
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                }}
              >
                {virtualState.visibleItems.map((folder: ComfyFolder) => {
                  return (
                    <FolderCard
                      key={folder.id}
                      folder={folder}
                      onClick={() => setSelectedFolderId(folder.id)}
                      isSelected={selectedFolderId === folder.id}
                      disableDnd
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Loading spinner */}
          {loading && (
            <div className="w-full flex justify-center py-4">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#6E29F6]"></div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-[12px] mt-[5px]">
          <Button
            variant="outline"
            onClick={onClose}
            className="h-[32px] px-[16px] border-[rgba(71,85,105,1)] text-[rgba(203,213,225,1)] bg-transparent hover:bg-[rgba(255,255,255,0.05)] rounded-[6px] font-['Inter'] text-[14px] font-medium"
          >
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={selectedFolderId === null || isSubmitting}
            className="h-[32px] px-[16px] bg-[rgba(110,41,246,1)] hover:bg-[rgba(124,58,237,1)] text-[rgba(248,250,252,1)] rounded-[6px] border-0 font-['Inter'] text-[14px] font-medium"
          >
            确定
          </Button>
        </div>
      </div>
    </div>
  );
}
