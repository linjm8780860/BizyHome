'use client';
import React, { useCallback, useMemo, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  MeasuringStrategy,
  CollisionDetection,
} from '@dnd-kit/core';
import { Folder as FolderIcon, FileCode, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

import { useLocalFile } from '@/store/loadingWorkflow';
import { vConfirm } from '@/components/vConfirm';
import { showErrorToast } from '@/utils/toast';
import { downloadJson } from '@/utils/downloadJson';
import { imageToOss, sanitizeFilename } from '@/components/common/upload/imageToOss';
import { toComfyui, isWorkflowValid, debounce } from '@/utils/utils';
import { appendFromFolderId, saveWorkbenchNavState } from '@/utils/workbenchNav';

import { ComfyFolder, DragActiveItem, Workflow } from '@/types/workbench';
import {
  createDraft,
  createFolder,
  deleteDraft,
  deleteFolder,
  renameDraft,
  renameFolder,
  copyDraft,
  moveDraft,
  moveFolder,
  batchDeleteDrafts,
} from '@/services/workbenchService';
import { useWorkbenchData } from '@/hooks/workbench/useWorkbenchData';

import WorkbenchHeader from '@/components/pc/workbench/WorkbenchHeader';
import FolderSection from '@/components/pc/workbench/FolderSection';
import WorkflowSection from '@/components/pc/workbench/WorkflowSection';
import CreateFolderDialog from '@/components/pc/workbench/CreateFolderDialog';
import CreateWorkflowDialog from '@/components/pc/workbench/CreateWorkflowDialog';
import MoveToFolderDialog from '@/components/pc/workbench/MoveToFolderDialog';
import EmptyState from '@/components/pc/workbench/EmptyState';

const customCollisionDetection: CollisionDetection = args => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    const folderCollision = pointerCollisions.find(c => String(c.id).startsWith('folder-drop-'));
    if (folderCollision) {
      return [folderCollision, ...pointerCollisions.filter(c => c.id !== folderCollision.id)];
    }
  }
  return pointerCollisions;
};

export default function WorkbenchPage() {
  const router = useRouter();
  const { setWorkflowJson, setWorkflowJsonName } = useLocalFile();
  const {
    currentFolderId,
    breadcrumbs,
    folders,
    loadedFolders,
    foldersTotal,
    foldersBufferLength,
    foldersLoading,
    folderPageSize,
    viewportOffset,
    jumpFolders,
    updateFolderPageSize,
    workflows,
    workflowsTotal,
    workflowsInitialLoading,
    workflowsMoreLoading,
    hasMore,
    loadMoreWorkflows,
    folderSearchKeyword,
    setFolderSearchKeyword,
    workflowSearchKeyword,
    setWorkflowSearchKeyword,
    sortOption,
    orderBy,
    handleSortChange,
    isBatchMode,
    setIsBatchMode,
    selectedWorkflows,
    setSelectedWorkflows,
    refreshAll,
    refreshWorkflows,
    refreshFolders,
    navigateToFolder,
    navigateToBreadcrumb,
    renameWorkflowLocally,
    renameFolderLocally,
    moveWorkflowLocally,
    moveFolderLocally,
    unfilteredFoldersTotal,
    unfilteredWorkflowsTotal,
    setUnfilteredFoldersTotal,
    setUnfilteredWorkflowsTotal,
    isRestored,
  } = useWorkbenchData();

  const workflowComposingRef = useRef(false);
  const [workflowInputValue, setWorkflowInputValue] = useState(workflowSearchKeyword);

  React.useEffect(() => {
    setWorkflowInputValue(workflowSearchKeyword);
  }, [workflowSearchKeyword]);

  const handleWorkflowInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setWorkflowInputValue(val);
    if (!workflowComposingRef.current) {
      setWorkflowSearchKeyword(val);
    }
  };

  const handleWorkflowCompositionStart = () => {
    workflowComposingRef.current = true;
  };

  const handleWorkflowCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    workflowComposingRef.current = false;
    setWorkflowSearchKeyword((e.target as HTMLInputElement).value);
  };

  const [showCreateFolderDialog, setShowCreateFolderDialog] = useState(false);
  const [folderRenameTarget, setFolderRenameTarget] = useState<ComfyFolder | null>(null);
  const [showCreateWorkflowDialog, setShowCreateWorkflowDialog] = useState(false);
  const [workflowMoveTarget, setWorkflowMoveTarget] = useState<Workflow | null>(null);
  const [activeDrag, setActiveDrag] = useState<DragActiveItem | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [dragScrollLocked, setDragScrollLocked] = useState<boolean>(false);
  const scrollRestoredRef = useRef(false);

  const handleScroll = useCallback(
    debounce(() => {
      if (scrollContainerRef.current) {
        try {
          const currentState = window.history.state || {};
          window.history.replaceState(
            {
              ...currentState,
              workbenchScrollTop: scrollContainerRef.current.scrollTop,
            },
            ''
          );
        } catch (e) {
          console.warn('Failed to sync scroll state to history.state:', e);
        }
      }
    }, 150),
    []
  );

  React.useEffect(() => {
    if (isRestored && !scrollRestoredRef.current && scrollContainerRef.current) {
      const historyState = typeof window !== 'undefined' ? window.history.state : null;
      const targetScrollTop = historyState?.workbenchScrollTop;
      if (targetScrollTop != null && targetScrollTop > 0) {
        scrollRestoredRef.current = true;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (scrollContainerRef.current) {
              scrollContainerRef.current.scrollTop = targetScrollTop;
            }
          });
        });
      }
    }
  }, [isRestored, workflows]);

  const openComfyuiFromWorkbench = useCallback(
    (
      url: string,
      options?: {
        method?: 'push' | 'open';
        target?: '_blank' | '_self';
      }
    ) => {
      saveWorkbenchNavState(currentFolderId, breadcrumbs);
      return toComfyui(appendFromFolderId(url, currentFolderId), {
        ...options,
        router,
      });
    },
    [currentFolderId, breadcrumbs, router]
  );

  // === Dnd-kit configuration ===
  // distance: 5px movement before drag starts (avoids click/drag conflict).
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const resolveActiveDrag = useCallback(
    (id: string): DragActiveItem | null => {
      if (id.startsWith('draft-')) {
        const draftId = parseInt(id.replace('draft-', ''), 10);
        const w = workflows.find(x => x.id === draftId);
        return w ? { type: 'draft', id: w.id, name: w.name } : null;
      }
      if (id.startsWith('folder-')) {
        const folderId = parseInt(id.replace('folder-', ''), 10);
        const f = folders.find(x => x.id === folderId);
        return f ? { type: 'folder', id: f.id, name: f.name } : null;
      }
      return null;
    },
    [workflows, folders]
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setActiveDrag(resolveActiveDrag(String(event.active.id)));
      if (scrollContainerRef.current) {
        const hasScroll =
          scrollContainerRef.current.scrollHeight > scrollContainerRef.current.clientHeight;
        setDragScrollLocked(hasScroll);
      }
    },
    [resolveActiveDrag]
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveDrag(null);
      setDragScrollLocked(false);
      const { active, over } = event;
      if (!over) return;

      const overIdStr = String(over.id);
      const activeIdStr = String(active.id);

      // Page-turn droppables are no-op on drop
      if (overIdStr === 'folder-page-prev' || overIdStr === 'folder-page-next') return;
      if (!overIdStr.startsWith('folder-drop-')) return;

      const targetFolderId = parseInt(overIdStr.replace('folder-drop-', ''), 10);

      // 不可以拖拽到自己当前所在的目录下
      if (targetFolderId === currentFolderId) return;

      try {
        if (activeIdStr.startsWith('draft-')) {
          const draftId = parseInt(activeIdStr.replace('draft-', ''), 10);
          await moveDraft(draftId, targetFolderId);
          moveWorkflowLocally(draftId, targetFolderId);
        } else if (activeIdStr.startsWith('folder-')) {
          const sourceFolderId = parseInt(activeIdStr.replace('folder-', ''), 10);
          if (sourceFolderId === targetFolderId) return;
          await moveFolder(sourceFolderId, targetFolderId);
          moveFolderLocally(sourceFolderId, targetFolderId);
        }
      } catch (err) {
        console.error('Move failed', err);
        showErrorToast('移动失败');
      }
    },
    [moveWorkflowLocally, moveFolderLocally, currentFolderId]
  );

  const handleDragCancel = useCallback(() => {
    setActiveDrag(null);
    setDragScrollLocked(false);
  }, []);

  // === Folder actions ===
  const handleCreateFolder = useCallback(
    async (name: string) => {
      await createFolder(name, currentFolderId);
      refreshFolders();
      setUnfilteredFoldersTotal(prev => prev + 1);
    },
    [currentFolderId, refreshFolders, setUnfilteredFoldersTotal]
  );

  const handleRenameFolder = useCallback(
    async (name: string) => {
      if (!folderRenameTarget) return;
      try {
        await renameFolder(folderRenameTarget.id, name);
        if (sortOption === 0) {
          renameFolderLocally(folderRenameTarget.id, name);
        } else {
          refreshFolders();
        }
      } catch {
        showErrorToast('重命名文件夹失败');
      } finally {
        setFolderRenameTarget(null);
      }
    },
    [folderRenameTarget, sortOption, renameFolderLocally, refreshFolders]
  );

  const handleDeleteFolder = useCallback(
    (folder: ComfyFolder) => {
      vConfirm('该操作将删除目录下的全部内容，操作后无法恢复，确认删除吗？', {
        confirmText: '确认删除',
        cancelText: '取消',
        confirmColor: 'bg-red-500',
      }).then(confirmed => {
        if (!confirmed) return;
        deleteFolder(folder.id)
          .then(() => {
            refreshAll();
            setUnfilteredFoldersTotal(prev => Math.max(0, prev - 1));
          })
          .catch(() => showErrorToast('删除文件夹失败'));
      });
    },
    [refreshAll, setUnfilteredFoldersTotal]
  );

  // === Workflow actions ===
  const handleCreateDraftBlank = useCallback(
    async (create_mode: string) => {
      const res = await createDraft('未命名工作流', create_mode, 0, currentFolderId);
      if (res.data?.id) {
        setWorkflowJsonName('未命名工作流');
        openComfyuiFromWorkbench(`/comfy-ui?load=blank&id=${res.data.id}`, { method: 'push' });
      }
    },
    [currentFolderId, openComfyuiFromWorkbench, setWorkflowJsonName]
  );

  const handleCreateDraftLocal = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async ev => {
        const content = ev.target?.result as string;
        if (!isWorkflowValid(content)) {
          showErrorToast('无效的工作流文件格式，请确保是一个正确的JSON文件');
          return;
        }
        const nameWithoutExt = file.name.replace(/\.json$/i, '');
        setWorkflowJsonName(nameWithoutExt);
        try {
          const uploadResult = await imageToOss(file, 'drafts');
          const contentKey = uploadResult.ossTokenFile.object_key;
          if (!contentKey) {
            showErrorToast('上传工作流失败');
            return;
          }
          const res = await createDraft(
            sanitizeFilename(nameWithoutExt),
            'LOCAL',
            0,
            currentFolderId,
            contentKey
          );
          if (res.data?.id) {
            setWorkflowJson(JSON.parse(content));
            openComfyuiFromWorkbench(`/comfy-ui?load=local&id=${res.data.id}`, { method: 'push' });
          }
        } catch {
          showErrorToast('创建工作流失败');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }, [currentFolderId, openComfyuiFromWorkbench, setWorkflowJson, setWorkflowJsonName]);

  const handleDeleteDraft = useCallback(
    (workflowId: number) => {
      vConfirm('确定要删除这个工作流吗？此操作无法恢复。').then(confirmed => {
        if (!confirmed) return;
        deleteDraft(workflowId)
          .then(() => {
            refreshWorkflows();
            setUnfilteredWorkflowsTotal(prev => Math.max(0, prev - 1));
          })
          .catch(() => showErrorToast('删除失败'));
      });
    },
    [refreshWorkflows, setUnfilteredWorkflowsTotal]
  );

  const handleRenameDraft = useCallback(
    async (workflow: Workflow, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed || trimmed === workflow.name) return;
      try {
        await renameDraft(workflow.id, trimmed);
        if (sortOption === 0) {
          renameWorkflowLocally(workflow.id, trimmed);
        } else {
          refreshWorkflows();
        }
      } catch {
        showErrorToast('重命名失败');
        throw new Error('Rename failed');
      }
    },
    [sortOption, renameWorkflowLocally, refreshWorkflows]
  );

  const handleCopyDraft = useCallback(
    async (workflow: Workflow) => {
      try {
        await copyDraft(workflow.id);
        refreshWorkflows();
      } catch {
        showErrorToast('复制失败');
      }
    },
    [refreshWorkflows]
  );

  const handleDownloadDraft = useCallback(async (workflow: Workflow) => {
    if (!workflow.content_url) {
      showErrorToast('无可用下载链接');
      return;
    }
    try {
      const res = await fetch(workflow.content_url);
      if (!res.ok) {
        throw new Error('网络响应异常');
      }
      const data = await res.json();
      downloadJson(data, workflow.name);
    } catch (err) {
      console.error('Download failed', err);
      showErrorToast('下载失败，请稍后重试');
    }
  }, []);

  const handleMoveWorkflow = useCallback(
    async (targetFolderId: number) => {
      if (!workflowMoveTarget) return;
      try {
        await moveDraft(workflowMoveTarget.id, targetFolderId);
        moveWorkflowLocally(workflowMoveTarget.id, targetFolderId);
      } catch {
        showErrorToast('移动失败');
      } finally {
        setWorkflowMoveTarget(null);
      }
    },
    [workflowMoveTarget, moveWorkflowLocally]
  );

  // === Batch ===
  const handleBatchDelete = useCallback(async () => {
    try {
      const deletedCount = selectedWorkflows.size;
      await batchDeleteDrafts(Array.from(selectedWorkflows));
      setSelectedWorkflows(new Set());
      setIsBatchMode(false);
      refreshWorkflows();
      setUnfilteredWorkflowsTotal(prev => Math.max(0, prev - deletedCount));
    } catch {
      showErrorToast('批量删除失败');
    }
  }, [
    selectedWorkflows,
    setSelectedWorkflows,
    setIsBatchMode,
    refreshWorkflows,
    setUnfilteredWorkflowsTotal,
  ]);

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedWorkflows(checked ? new Set(workflows.map(w => w.id)) : new Set());
    },
    [workflows, setSelectedWorkflows]
  );

  const handleSelectChange = useCallback(
    (id: number, checked: boolean) => {
      setSelectedWorkflows(prev => {
        const next = new Set(prev);
        if (checked) next.add(id);
        else next.delete(id);
        return next;
      });
    },
    [setSelectedWorkflows]
  );
  const showEmpty =
    !workflowsInitialLoading &&
    !foldersLoading &&
    unfilteredFoldersTotal === 0 &&
    unfilteredWorkflowsTotal === 0 &&
    folderSearchKeyword === '' &&
    workflowSearchKeyword === '';

  const hasFolderSection = unfilteredFoldersTotal > 0 || folderSearchKeyword !== '';
  const draggingFolderId = activeDrag?.type === 'folder' ? activeDrag.id : null;

  const dragOverlay = useMemo(() => {
    if (!activeDrag) return null;
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-[#1E293B] border border-[#E2E8F0] rounded-lg shadow-2xl text-white text-sm whitespace-nowrap cursor-grabbing">
        {activeDrag.type === 'folder' ? (
          <FolderIcon className="w-4 h-4 text-[#E2E8F0]" />
        ) : (
          <FileCode className="w-4 h-4 text-[#E2E8F0]" />
        )}
        <span className="max-w-[200px] truncate">{activeDrag.name}</span>
      </div>
    );
  }, [activeDrag]);

  return (
    <div className="flex flex-col h-full bg-[#02061] w-full text-white min-h-0">
      <DndContext
        sensors={sensors}
        collisionDetection={customCollisionDetection}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        autoScroll={false}
        measuring={{
          droppable: {
            strategy: MeasuringStrategy.Always,
          },
        }}
      >
        <WorkbenchHeader
          breadcrumbs={breadcrumbs}
          onNavigateBreadcrumb={navigateToBreadcrumb}
          sortOption={sortOption}
          orderBy={orderBy}
          onSortChange={handleSortChange}
          isBatchMode={isBatchMode}
          selectedCount={selectedWorkflows.size}
          isSelectAll={selectedWorkflows.size === workflows.length && workflows.length > 0}
          onSelectAllChange={handleSelectAll}
          onEnterBatchMode={() => setIsBatchMode(true)}
          onExitBatchMode={() => {
            setIsBatchMode(false);
            setSelectedWorkflows(new Set());
          }}
          onDeleteSelected={handleBatchDelete}
          onCreateFolderClick={() => setShowCreateFolderDialog(true)}
          onCreateWorkflowClick={() => setShowCreateWorkflowDialog(true)}
          currentFolderId={currentFolderId}
          draggingFolderId={draggingFolderId}
        />

        {/* Frozen folder area */}
        {hasFolderSection && (
          <div className="pt-4 bg-[#02061] z-10 flex-shrink-0 w-full">
            <FolderSection
              folders={folders}
              loadedFolders={loadedFolders}
              total={foldersTotal}
              bufferLength={foldersBufferLength}
              viewportOffset={viewportOffset}
              pageSize={folderPageSize}
              isLoading={foldersLoading}
              draggingFolderId={draggingFolderId}
              onJump={jumpFolders}
              onPageSizeChange={updateFolderPageSize}
              onNavigate={navigateToFolder}
              onRename={folder => setFolderRenameTarget(folder)}
              onDelete={handleDeleteFolder}
              searchKeyword={folderSearchKeyword}
              onSearchChange={setFolderSearchKeyword}
            />
          </div>
        )}

        {/* Workflow header (frozen) */}
        {(unfilteredFoldersTotal > 0 ||
          folderSearchKeyword !== '' ||
          unfilteredWorkflowsTotal > 0 ||
          workflowSearchKeyword !== '' ||
          workflowsInitialLoading) && (
          <div className="pl-[8px] pb-[8px] pr-6 md:pr-12 pt-4 flex-shrink-0 flex items-center gap-4 w-full">
            <h2 className="text-[14px] font-semibold text-slate-400 font-['PingFang_SC'] shrink-0">
              工作流 ({workflowsTotal})
            </h2>

            <div className="relative w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-[14px] h-[14px] text-[rgba(100,116,139,1)]" />
              <Input
                placeholder="搜索工作流"
                value={workflowInputValue}
                onChange={handleWorkflowInputChange}
                onCompositionStart={handleWorkflowCompositionStart}
                onCompositionEnd={handleWorkflowCompositionEnd}
                className="w-full bg-transparent border-[rgba(51,65,85,1)] border-solid border text-[rgba(241,245,249,1)] rounded-[8px] pl-9 h-[32px] font-['Inter'] text-[13px] focus:border-[rgba(100,116,139,1)] focus:ring-0"
              />
            </div>
          </div>
        )}

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={`flex-1 min-h-0 w-full pb-12 scrollbar-custom ${dragScrollLocked ? 'overflow-y-hidden pr-[11px]' : 'overflow-y-auto'}`}
        >
          {showEmpty ? (
            <EmptyState />
          ) : (
            <WorkflowSection
              workflows={workflows}
              isInitialLoading={workflowsInitialLoading}
              isMoreLoading={workflowsMoreLoading}
              hasMore={hasMore}
              onLoadMore={loadMoreWorkflows}
              isBatchMode={isBatchMode}
              selectedWorkflows={selectedWorkflows}
              onSelectChange={handleSelectChange}
              onWorkflowClick={w =>
                openComfyuiFromWorkbench(`/comfy-ui?load=local&id=${w.id}`, {
                  method: 'open',
                  target: '_blank',
                })
              }
              onRename={handleRenameDraft}
              onCopy={handleCopyDraft}
              onDownload={handleDownloadDraft}
              onDelete={w => handleDeleteDraft(w.id)}
              onMove={w => setWorkflowMoveTarget(w)}
            />
          )}
        </div>

        <DragOverlay dropAnimation={null}>{dragOverlay}</DragOverlay>
      </DndContext>

      <CreateFolderDialog
        isOpen={showCreateFolderDialog || !!folderRenameTarget}
        isRename={!!folderRenameTarget}
        initialName={folderRenameTarget ? folderRenameTarget.name : ''}
        onClose={() => {
          setShowCreateFolderDialog(false);
          setFolderRenameTarget(null);
        }}
        onConfirm={folderRenameTarget ? handleRenameFolder : handleCreateFolder}
      />

      <CreateWorkflowDialog
        isOpen={showCreateWorkflowDialog}
        onClose={() => setShowCreateWorkflowDialog(false)}
        onCreateBlank={handleCreateDraftBlank}
        onOpenLocal={handleCreateDraftLocal}
      />

      <MoveToFolderDialog
        isOpen={!!workflowMoveTarget}
        onClose={() => setWorkflowMoveTarget(null)}
        onConfirm={handleMoveWorkflow}
        currentFolderId={currentFolderId}
      />
    </div>
  );
}
