import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import newFolderIcon from '@/assets/images/new-folder.svg';
import BreadcrumbNav from './BreadcrumbNav';
import SortDropdown from './SortDropdown';
import BatchOperationBar from './BatchOperationBar';
import { BreadcrumbItem, OrderBy, SortOption } from '@/types/workbench';

interface WorkbenchHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  onNavigateBreadcrumb: (index: number) => void;

  // Sort
  sortOption: SortOption;
  orderBy: OrderBy;
  onSortChange: (sort: SortOption, order: OrderBy) => void;

  // Batch
  isBatchMode: boolean;
  selectedCount: number;
  isSelectAll: boolean;
  onSelectAllChange: (checked: boolean) => void;
  onEnterBatchMode: () => void;
  onExitBatchMode: () => void;
  onDeleteSelected: () => void;

  // Actions
  onCreateFolderClick: () => void;
  onCreateWorkflowClick: () => void;

  currentFolderId?: number;
  draggingFolderId?: number | null;
}

export default function WorkbenchHeader({
  breadcrumbs,
  onNavigateBreadcrumb,

  sortOption,
  orderBy,
  onSortChange,

  isBatchMode,
  selectedCount,
  isSelectAll,
  onSelectAllChange,
  onEnterBatchMode,
  onExitBatchMode,
  onDeleteSelected,

  onCreateFolderClick,
  onCreateWorkflowClick,
  currentFolderId,
  draggingFolderId,
}: WorkbenchHeaderProps) {
  return (
    <div className="flex flex-col gap-[16px] w-full sticky top-0 bg-[rgba(2,6,23,1)] z-40 pt-[16px] pl-[8px] pr-6 md:pr-12 border-b border-[rgba(255,255,255,0.05)]">
      {/* Top Row: Title + Actions */}
      <div className="flex justify-between items-center w-full">
        <h1 className="text-[20px] font-semibold text-[rgba(241,245,249,1)] font-['Inter'] leading-[28px]">
          我的工作流
        </h1>

        <div className="flex items-center gap-3">
          <Button
            onClick={onCreateFolderClick}
            className="bg-[rgba(30,41,59,1)] hover:bg-[rgba(51,65,85,1)] text-[rgba(241,245,249,1)] h-[36px] px-4 rounded-[8px] flex items-center gap-2 border-0 font-['SF_Pro'] text-[14px]"
          >
            <img
              src={newFolderIcon.src}
              alt="New Folder"
              className="w-[14px] h-[12px] opacity-80"
            />
            新建文件夹
          </Button>

          <Button
            onClick={onCreateWorkflowClick}
            className="bg-[rgba(110,41,246,1)] hover:bg-[rgba(124,58,237,1)] text-white h-[36px] px-4 rounded-[8px] flex items-center gap-2 border-0 font-['SF_Pro'] text-[14px]"
          >
            <Plus className="w-4 h-4" />
            新建工作流
          </Button>
        </div>
      </div>

      {/* Middle Row: Breadcrumbs + Batch/Sort */}
      <div className="flex justify-between items-center w-full gap-0">
        <div className="flex-1 min-w-0">
          <BreadcrumbNav
            breadcrumbs={breadcrumbs}
            onNavigate={onNavigateBreadcrumb}
            currentFolderId={currentFolderId}
            draggingFolderId={draggingFolderId}
          />
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <BatchOperationBar
            isBatchMode={isBatchMode}
            selectedCount={selectedCount}
            isSelectAll={isSelectAll}
            onSelectAllChange={onSelectAllChange}
            onEnterBatchMode={onEnterBatchMode}
            onExitBatchMode={onExitBatchMode}
            onDeleteSelected={onDeleteSelected}
          />

          <div className="w-px bg-[rgba(51,65,85,1)] h-[15px] mx-2 opacity-50"></div>
          <SortDropdown currentSort={sortOption} currentOrder={orderBy} onChange={onSortChange} />
        </div>
      </div>
    </div>
  );
}
