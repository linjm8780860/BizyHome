'use client';

import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import ModelItem from '@/app/pc/community/components/ModelItem';
import McpItem from '@/app/pc/search/components/McpItem';
import CreationItem from '../CreationItem';
import noPublishIcon from '@/assets/images/user_space/noPublish.svg';
import { SubTabType } from './utils';

interface PublishedContentListProps {
  activeSubTab: SubTabType;
  creations: any[];
  models: any[];
  mcpServers: any[];
  loading: boolean;
  isFirstLoad: boolean;
  layoutReady: boolean;
  gridConfig: any;
  selectedIds: Set<string>;
  showBatch: boolean;
  handleSelect: (id: string, checked: boolean) => void;
  handleModelClick: (id: string) => void;
  handleMcpClick: (id: string) => void;
  handleCreationClick: (id: number) => void;
  handleCreationDelete: (id: number) => void;
  handleCreationDownload: (item: any) => void;
  handleCreationEdit: (id: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  isOwner?: boolean;
}

export function PublishedContentList({
  activeSubTab,
  creations,
  models,
  mcpServers,
  loading,
  layoutReady,
  gridConfig,
  selectedIds,
  showBatch,
  handleSelect,
  handleModelClick,
  handleMcpClick,
  handleCreationClick,
  handleCreationDelete,
  handleCreationDownload,
  handleCreationEdit,
  containerRef,
  isOwner,
}: PublishedContentListProps) {
  const hasData =
    activeSubTab === 'creation'
      ? creations.length > 0
      : activeSubTab === 'mcp'
        ? mcpServers.length > 0
        : models.length > 0;

  const renderEmpty = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-500">
      <Image src={noPublishIcon} alt="暂无数据" width={240} height={240} />
      <p>暂无数据</p>
    </div>
  );

  return (
    <div className="relative min-h-[400px]">
      {/* 顶层加载：任何时候加载且没数据时显示大的居中 Loading，避免闪烁/空白 */}
      {loading && !hasData && (
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" />
        </div>
      )}

      <div className={cn(!hasData && loading ? 'hidden' : 'block')}>
        {activeSubTab === 'creation' ? (
          creations.length === 0 && !loading ? (
            renderEmpty()
          ) : (
            <div
              className={cn(
                'grid gap-4 px-4 pb-10 transition-opacity duration-300',
                layoutReady || creations.length > 0 ? 'opacity-100' : 'opacity-0'
              )}
              style={{ gridTemplateColumns: `repeat(${gridConfig.gridCols}, 1fr)` }}
            >
              {creations.map(creation => (
                <CreationItem
                  key={creation.id}
                  item={creation}
                  itemHeight={gridConfig.itemHeight}
                  selected={selectedIds.has(creation.id.toString())}
                  showBatch={showBatch}
                  isOwner={isOwner}
                  onSelect={checked => handleSelect(creation.id.toString(), checked)}
                  onClick={() => handleCreationClick(creation.id)}
                  onDelete={e => {
                    e.stopPropagation();
                    handleCreationDelete(creation.id);
                  }}
                  onDownload={e => {
                    e.stopPropagation();
                    handleCreationDownload(creation);
                  }}
                  onEdit={e => {
                    e.stopPropagation();
                    handleCreationEdit(creation.id);
                  }}
                />
              ))}
            </div>
          )
        ) : activeSubTab === 'mcp' ? (
          mcpServers.length === 0 && !loading ? (
            renderEmpty()
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 px-4">
              {mcpServers.map(server => (
                <McpItem
                  key={server.id}
                  server={server}
                  onClick={() => handleMcpClick(server.id)}
                />
              ))}
            </div>
          )
        ) : models.length === 0 && !loading ? (
          renderEmpty()
        ) : (
          <div
            className={cn(
              'grid gap-4 px-4 pb-10 transition-opacity duration-300',
              layoutReady || models.length > 0 ? 'opacity-100' : 'opacity-0'
            )}
            style={{ gridTemplateColumns: `repeat(${gridConfig.gridCols}, 1fr)` }}
          >
            {models.map(model => (
              <ModelItem
                key={model.id}
                model={model}
                gridConfig={gridConfig}
                selectedModels={selectedIds}
                showBatch={showBatch}
                onModelSelect={(_, checked) => handleSelect(model.id, checked)}
                onModelClick={handleModelClick}
                tagname={() => ''}
                root={containerRef}
              />
            ))}
          </div>
        )}

        {loading && hasData && (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500" />
          </div>
        )}
      </div>
    </div>
  );
}
