import React, { useEffect, useRef } from 'react';
import WorkflowCard from './WorkflowCard';
import { Workflow } from '@/types/workbench';

interface WorkflowSectionProps {
  workflows: Workflow[];
  isInitialLoading: boolean;
  isMoreLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;

  isBatchMode: boolean;
  selectedWorkflows: Set<number>;
  onSelectChange: (id: number, checked: boolean) => void;

  onWorkflowClick: (workflow: Workflow) => void;
  onRename: (workflow: Workflow, newName: string) => Promise<void> | void;
  onCopy: (workflow: Workflow) => void;
  onDownload: (workflow: Workflow) => void;
  onDelete: (workflow: Workflow) => void;
  onMove: (workflow: Workflow) => void;
}

export default function WorkflowSection({
  workflows,
  isInitialLoading,
  isMoreLoading,
  hasMore,
  onLoadMore,
  isBatchMode,
  selectedWorkflows,
  onSelectChange,
  onWorkflowClick,
  onRename,
  onCopy,
  onDownload,
  onDelete,
  onMove,
}: WorkflowSectionProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) onLoadMore();
        });
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, onLoadMore, workflows.length]);

  if (isInitialLoading) {
    return (
      <div className="flex-1 w-full flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6E29F6]"></div>
      </div>
    );
  }

  if (workflows.length === 0) {
    return (
      <div className="flex-1 w-full flex items-center justify-center min-h-[200px] text-slate-500 text-[14px]">
        未搜到相关工作流
      </div>
    );
  }

  return (
    <div className="w-full pb-8 mt-[25px]">
      <div className="pl-[8px] pr-6 md:pr-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-[24px]">
          {workflows.map(workflow => (
            <WorkflowCard
              key={`workflow-${workflow.id}`}
              workflow={workflow}
              isBatchMode={isBatchMode}
              isSelected={selectedWorkflows.has(workflow.id)}
              onSelectChange={checked => onSelectChange(workflow.id, checked)}
              onClick={() => onWorkflowClick(workflow)}
              onRename={newName => onRename(workflow, newName)}
              onCopy={() => onCopy(workflow)}
              onDownload={() => onDownload(workflow)}
              onDelete={() => onDelete(workflow)}
              onMove={() => onMove(workflow)}
            />
          ))}
        </div>

        {/* Sentinel for IntersectionObserver - placed below grid */}
        {hasMore && <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />}

        {isMoreLoading && (
          <div className="w-full flex justify-center p-6">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#6E29F6]"></div>
          </div>
        )}
      </div>
    </div>
  );
}
