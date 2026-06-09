import React, { useEffect, useState, useRef, useMemo } from 'react';
import Image from 'next/image';
import noPublishIcon from '@/assets/images/user_space/noPublish.svg';
// import { downloadFilesAsZip, downloadUrlAsFile } from '@/utils/batchDownload';
import { downloadFilesAsZip } from '@/utils/batchDownload';
import { useUserspaceStore } from '@/store/userspaceStore';
import { TaskOutput } from '@/types/userspace';
import { Download, Trash2, Check, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { userspaceApi } from '@/services/userspaceService';
import { vConfirm } from '@/components/vConfirm';
import { cn } from '@/lib/utils';
import { toComfyui } from '@/utils/utils';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { format } from 'date-fns';
import { useVirtualModelGrid } from '@/app/pc/community/hooks/useVirtualModelGrid';
import { DateRange } from 'react-day-picker';
import { clientFetch } from '@/utils/clientFetch';
import ImageViewer from '@/components/pc/models/ImageViewer';
import VideoPlayer from '@/components/pc/models/VideoPlayer';
import UnknownFile from '@/components/pc/models/UnknownFile';
import AudioPlayerModal from './AudioPlayerModal';
import PublishWorkModal from './PublishWorkModal';
import ModelViewer from '@/components/pc/models/ModelViewer';
import TextViewer from '@/components/pc/models/TextViewer';
import { isModelFile, isFileExt } from '@/utils/fileTypes';

import GenerationItem from './GenerationItem';

interface MyGenerationsProps {
  userId: string;
}

export default function MyGenerations({ userId }: MyGenerationsProps) {
  const {
    taskOutputs,
    taskOutputsLoading,
    taskOutputsHasMore,
    taskOutputsPage,
    fetchTaskOutputs,
    refreshTaskOutputsByTaskId,
    updateTaskOutputsPublished,
  } = useUserspaceStore();

  const [loadingMore, setLoadingMore] = useState(false);
  const { toast } = useToast();

  // 批量操作状态
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  // 日期范围筛选
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

  // 虚拟网格布局
  const containerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { gridConfig, layoutReady } = useVirtualModelGrid({
    models: taskOutputs,
    containerRef,
  });

  // 预览状态
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);
  const [isAudioPlayerOpen, setIsAudioPlayerOpen] = useState(false);
  const [isModelViewerOpen, setIsModelViewerOpen] = useState(false);
  const [isTextViewerOpen, setIsTextViewerOpen] = useState(false);
  const [isUnknownFileOpen, setIsUnknownFileOpen] = useState(false);

  // 发布作品弹窗状态
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [outputToPublish, setOutputToPublish] = useState<TaskOutput | null>(null);

  // 过滤出图片用于图片查看器
  const imageUrls = useMemo(() => {
    return taskOutputs
      .filter(item => !['.mp4', '.webm', '.glb', '.gltf'].includes(item.output_ext || ''))
      .map(item => item.object_url);
  }, [taskOutputs]);

  // 映射图片在原列表中的索引
  const imageOutputIds = useMemo(() => {
    return taskOutputs
      .filter(item => !['.mp4', '.webm', '.glb', '.gltf'].includes(item.output_ext || ''))
      .map(item => item.id);
  }, [taskOutputs]);

  useEffect(() => {
    fetchTaskOutputs(userId, {
      type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'],
      page_size: 20,
      current: 1,
      start_time: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd 00:00:00') : undefined,
      end_time: dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd 23:59:59') : undefined,
    });
  }, [userId, dateRange, fetchTaskOutputs]);

  // 滚动到底部自动加载
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        if (entry.isIntersecting && taskOutputsHasMore && !loadingMore && !taskOutputsLoading) {
          handleLoadMore();
        }
      },
      {
        rootMargin: '100px', // 距离底部 100px 时触发
      }
    );

    if (sentinelRef.current) {
      observer.observe(sentinelRef.current);
    }

    return () => {
      if (sentinelRef.current) {
        observer.unobserve(sentinelRef.current);
      }
    };
  }, [taskOutputsHasMore, loadingMore, taskOutputsLoading]);

  const handleLoadMore = async () => {
    if (loadingMore || !taskOutputsHasMore) return;
    setLoadingMore(true);
    try {
      await fetchTaskOutputs(
        userId,
        {
          type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'],
          page_size: 20,
          current: taskOutputsPage + 1,
          start_time: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd 00:00:00') : undefined,
          end_time: dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd 23:59:59') : undefined,
        },
        true
      );
    } catch (error) {
      console.error('Load more failed:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  /* 单个图片直接下载：用 fetch blob 方式触发浏览器下载，避免直接打开 */
  const handleDownload = async (e: React.MouseEvent, item: TaskOutput) => {
    e.stopPropagation();
    // try {
    //   await downloadUrlAsFile(item.object_url);
    // } catch (err) {
    //   console.error('Single download failed', err);
    // Fallback: open in new tab if blob fetch fails
    window.open(item.object_url, '_blank');
    // }
  };

  const handleDelete = async (e: React.MouseEvent, item: TaskOutput) => {
    e.stopPropagation();
    const confirmed = await vConfirm('确定要删除这条生成记录吗？删除后无法恢复。');
    if (!confirmed) return;

    try {
      await userspaceApi.deleteTaskOutput([item.id]);
      toast({ title: '删除成功', className: 'bg-green-500/60 text-white border-green-600' });
      // 重新加载列表
      fetchTaskOutputs(userId, {
        type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'],
        page_size: 20,
        current: 1,
        start_time: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd 00:00:00') : undefined,
        end_time: dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd 23:59:59') : undefined,
      });
    } catch (error) {
      console.error('Delete task output failed:', error);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedItems.size === 0) return;
    const confirmed = await vConfirm(
      `确定要删除选中的 ${selectedItems.size} 条记录吗？删除后无法恢复。`
    );
    if (!confirmed) return;

    try {
      await userspaceApi.deleteTaskOutput(Array.from(selectedItems));
      toast({
        title: '删除成功',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 2000,
      });
      setSelectedItems(new Set());
      setIsBatchMode(false);
      // 重新加载列表
      fetchTaskOutputs(userId, {
        type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'],
        page_size: 20,
        current: 1,
        start_time: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd 00:00:00') : undefined,
        end_time: dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd 23:59:59') : undefined,
      });
    } catch (error) {
      console.error('Batch delete failed:', error);
    }
  };

  const [isDownloading, setIsDownloading] = useState(false);

  const handleBatchDownload = async () => {
    if (selectedItems.size === 0 || isDownloading) return;

    setIsDownloading(true);
    try {
      const items = taskOutputs.filter(item => selectedItems.has(item.id));
      const files = items.map(item => ({
        url: item.object_url,
        filename: `generation_${item.id}${item.output_ext || '.png'}`,
      }));

      await downloadFilesAsZip(
        files,
        `my_generations_${format(new Date(), 'yyyyMMdd_HHmmss')}.zip`,
        progress => {
          // Could update a progress toast here if using a toast library that supports updates by ID
          console.log(`Downloading: ${progress.completed}/${progress.total}`);
        }
      );

      toast({
        title: '下载完成',
        description: '文件已打包下载',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 3000,
      });

      setIsBatchMode(false);
      setSelectedItems(new Set());
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: '下载失败',
        description: '请稍后重试',
        variant: 'destructive',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleItemClick = (output: TaskOutput, index: number) => {
    if (isBatchMode) {
      const newSelected = new Set(selectedItems);
      if (newSelected.has(output.id)) {
        newSelected.delete(output.id);
      } else {
        newSelected.add(output.id);
      }
      setSelectedItems(newSelected);
    } else {
      setSelectedItemIndex(index);
      const ext = output.output_ext || '';
      if (ext === '.mp4' || ext === '.webm') {
        setIsVideoPlayerOpen(true);
      } else if (isModelFile(ext)) {
        setIsModelViewerOpen(true);
      } else if (isFileExt(ext)) {
        setIsTextViewerOpen(true);
      } else if (
        ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.heic', '.heif'].includes(ext) ||
        !ext
      ) {
        setIsViewerOpen(true);
      } else if (
        [
          '.flac',
          '.alac',
          '.m4a',
          '.ape',
          '.mp3',
          '.aac',
          '.ogg',
          '.wma',
          '.opus',
          '.wav',
          '.aiff',
          '.aif',
          '.mid',
          '.midi',
        ].includes(ext)
      ) {
        setIsAudioPlayerOpen(true);
      } else {
        setIsUnknownFileOpen(true);
      }
    }
  };

  const toggleSelectAll = () => {
    if (selectedItems.size === taskOutputs.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(taskOutputs.map(item => item.id)));
    }
  };

  return (
    <div className="space-y-6 relative overflow-visible">
      <div
        className="absolute right-0 top-0 flex items-center gap-4 z-10 pointer-events-none -translate-y-14"
        style={{ height: '40px' }}
      >
        {isBatchMode ? (
          <div className="flex items-center gap-3 bg-[#1E1E2E] rounded-full px-4 py-1 pointer-events-auto">
            <div className="flex items-center gap-2 mr-2">
              <div
                className={cn(
                  'w-4 h-4 border rounded cursor-pointer flex items-center justify-center',
                  selectedItems.size === taskOutputs.length && taskOutputs.length > 0
                    ? 'bg-purple-600 border-purple-600'
                    : 'border-gray-400'
                )}
                onClick={toggleSelectAll}
              >
                {selectedItems.size === taskOutputs.length && taskOutputs.length > 0 && (
                  <Check className="w-3 h-3 text-white" />
                )}
              </div>
              <span className="text-sm text-gray-300">全选</span>
              <span className="text-sm text-gray-500 ml-1">已选择{selectedItems.size}项</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-300 hover:text-white hover:bg-white/10 h-8 px-3"
              onClick={handleBatchDownload}
              disabled={selectedItems.size === 0 || isDownloading}
            >
              {isDownloading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-3 w-3 border-t-2 border-b-2 border-white"></div>
                  <span>正在下载中...</span>
                </div>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-1" /> 下载
                </>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-8 px-3"
              onClick={handleBatchDelete}
              disabled={selectedItems.size === 0}
            >
              <Trash2 className="w-4 h-4 mr-1" /> 删除
            </Button>
            <div className="w-px h-4 bg-gray-700 mx-1"></div>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-white h-8 px-2"
              onClick={() => {
                setIsBatchMode(false);
                setSelectedItems(new Set());
              }}
            >
              取消
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3 pointer-events-auto">
            <Button
              variant="ghost"
              className="bg-[#1E1E2E] text-gray-400 hover:text-white hover:bg-[#334156] rounded-full px-4 h-9 gap-2"
              onClick={() => setIsBatchMode(true)}
            >
              <Settings2 className="w-4 h-4" />
              管理
            </Button>

            <DateRangePicker date={dateRange} onDateChange={setDateRange} maxDate={new Date()} />
          </div>
        )}
      </div>

      {taskOutputsLoading && taskOutputs.length === 0 ? (
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      ) : (
        <div
          className={cn(
            'transition-opacity duration-300',
            taskOutputsLoading ? 'opacity-50' : 'opacity-100'
          )}
        >
          {taskOutputs.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-500 ">
              <Image src={noPublishIcon} alt="暂无数据" width={240} height={240} />
              <p>暂无数据</p>
            </div>
          ) : (
            <div
              ref={containerRef}
              className={cn(
                'grid gap-4 w-full px-4 pb-10',
                layoutReady ? 'opacity-100' : 'opacity-0'
              )}
              style={{
                gridTemplateColumns: `repeat(${gridConfig.gridCols}, 1fr)`,
              }}
            >
              {taskOutputs.map((item, index) => (
                <GenerationItem
                  key={item.id}
                  item={item}
                  index={index}
                  isBatchMode={isBatchMode}
                  isSelected={selectedItems.has(item.id)}
                  itemHeight={gridConfig.itemHeight}
                  onClick={handleItemClick}
                  onDownload={handleDownload}
                  onDelete={handleDelete}
                  onRegenerate={async (output: TaskOutput, e: React.MouseEvent) => {
                    e.stopPropagation();
                    // 根据任务类型跳转
                    if (output.task_type === 'WEBAPP') {
                      try {
                        // 获取 AI 应用的 model_id
                        const res = await clientFetch(
                          `/x/v1/bizy_models/versions/${output.bizy_model_version_id}`
                        );
                        const modelId = res?.data?.bizy_model_id || output.bizy_model_version_id;
                        window.open(`/community/app/${modelId}?taskId=${output.task_id}`, '_blank');
                      } catch (error) {
                        console.error('Failed to fetch app detail:', error);
                        window.open(
                          `/community/app/${output.bizy_model_version_id}?taskId=${output.task_id}`,
                          '_blank'
                        );
                      }
                    } else if (output.task_type === 'ONLINE_COMFYUI') {
                      try {
                        // 1. 获取工作流元数据
                        const res = await clientFetch(
                          `/w/v1/comfy/task/output/${output.id}/workflow`,
                          {
                            method: 'GET',
                          }
                        ).catch(error => {
                          console.error('获取工作流失败:', error);
                          return { code: -1 };
                        });

                        if (res.code === 20000 || res.status) {
                          // 2. 创建新画布
                          const resDraft = await clientFetch('/x/v1/comfy/draft', {
                            method: 'POST',
                            body: {
                              name: res.data.name,
                              create_mode: 'TASK_OUTPUT',
                              comfy_task_output_id: output.id,
                              type: 2,
                            },
                          });

                          // 3. 跳转到新画布
                          await toComfyui(`/comfy-ui?id=${resDraft.data.id}&load=local`, {
                            method: 'open',
                            target: '_blank',
                          });
                        }
                      } catch (error) {
                        console.error('ONLINE_COMFYUI 再次生成失败:', error);
                      }
                    } else if (output.task_type === 'PLAYGROUND') {
                      if (output.task_id) {
                        window.open(`/pc/playground?restore_output_id=${output.task_id}`, '_blank');
                      } else {
                        window.open(`/pc/playground`, '_blank');
                      }
                    }
                  }}
                  onPublish={(item, e) => {
                    e.stopPropagation();
                    setOutputToPublish(item);
                    setIsPublishModalOpen(true);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 发布作品弹窗 */}
      {outputToPublish && (
        <PublishWorkModal
          open={isPublishModalOpen}
          onOpenChange={setIsPublishModalOpen}
          initialOutput={outputToPublish}
          userId={userId}
          onSuccess={publishedIds => {
            // 如果返回了发布的 ID，直接在前端更新状态
            if (publishedIds && publishedIds.length > 0) {
              updateTaskOutputsPublished(publishedIds);
            } else {
              // 兜底逻辑：局部刷新该任务下的作品状态
              refreshTaskOutputsByTaskId(userId, outputToPublish.task_id);
            }
          }}
        />
      )}

      {/* 加载哨兵元素 - 只有在列表不为空时才显示，防止空列表时自动加载下一页 */}
      {taskOutputs.length > 0 && <div ref={sentinelRef} className="h-1 w-full" />}

      {/* 加载动画提示 */}
      {loadingMore && (
        <div className="flex justify-center items-center py-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      )}

      {/* 预览组件 */}
      <ViewersSection
        isViewerOpen={isViewerOpen}
        setIsViewerOpen={setIsViewerOpen}
        isVideoPlayerOpen={isVideoPlayerOpen}
        setIsVideoPlayerOpen={setIsVideoPlayerOpen}
        isAudioPlayerOpen={isAudioPlayerOpen}
        setIsAudioPlayerOpen={setIsAudioPlayerOpen}
        isModelViewerOpen={isModelViewerOpen}
        setIsModelViewerOpen={setIsModelViewerOpen}
        isTextViewerOpen={isTextViewerOpen}
        setIsTextViewerOpen={setIsTextViewerOpen}
        isUnknownFileOpen={isUnknownFileOpen}
        setIsUnknownFileOpen={setIsUnknownFileOpen}
        taskOutputs={taskOutputs}
        selectedItemIndex={selectedItemIndex}
        imageUrls={imageUrls}
        imageOutputIds={imageOutputIds}
        onRefresh={() =>
          fetchTaskOutputs(
            userId,
            { type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'], current: 1, page_size: 20 },
            true
          )
        }
      />
    </div>
  );
}

interface ViewersSectionProps {
  isViewerOpen: boolean;
  setIsViewerOpen: (v: boolean) => void;
  isVideoPlayerOpen: boolean;
  setIsVideoPlayerOpen: (v: boolean) => void;
  isAudioPlayerOpen: boolean;
  setIsAudioPlayerOpen: (v: boolean) => void;
  isModelViewerOpen: boolean;
  setIsModelViewerOpen: (v: boolean) => void;
  isTextViewerOpen: boolean;
  setIsTextViewerOpen: (v: boolean) => void;
  isUnknownFileOpen: boolean;
  setIsUnknownFileOpen: (v: boolean) => void;
  taskOutputs: TaskOutput[];
  selectedItemIndex: number;
  imageUrls: string[];
  imageOutputIds: number[];
  onRefresh: () => void;
}

const ViewersSection = ({
  isViewerOpen,
  setIsViewerOpen,
  isVideoPlayerOpen,
  setIsVideoPlayerOpen,
  isAudioPlayerOpen,
  setIsAudioPlayerOpen,
  isModelViewerOpen,
  setIsModelViewerOpen,
  isTextViewerOpen,
  setIsTextViewerOpen,
  isUnknownFileOpen,
  setIsUnknownFileOpen,
  taskOutputs,
  selectedItemIndex,
  imageUrls,
  imageOutputIds,
  onRefresh,
}: ViewersSectionProps) => {
  const item = taskOutputs[selectedItemIndex];
  if (!item) return null;

  return (
    <>
      {isViewerOpen && (
        <ImageViewer
          open={isViewerOpen}
          onOpenChange={setIsViewerOpen}
          imageUrl={item.object_url}
          imageUrls={imageUrls}
          initialIndex={imageUrls.indexOf(item.object_url)}
          ouput_id={item.id}
          outputIds={imageOutputIds}
          taskId={item.task_id}
          onImageDeleted={onRefresh}
          hideActions={true}
        />
      )}
      {isVideoPlayerOpen && (
        <VideoPlayer
          open={isVideoPlayerOpen}
          onOpenChange={setIsVideoPlayerOpen}
          videoUrl={item.object_url}
          output_id={item.id}
          taskId={item.task_id}
          onVideoDeleted={onRefresh}
          hideActions={true}
        />
      )}
      {isAudioPlayerOpen && (
        <AudioPlayerModal
          open={isAudioPlayerOpen}
          onOpenChange={setIsAudioPlayerOpen}
          fileUrl={item.object_url}
        />
      )}
      {isModelViewerOpen && (
        <ModelViewer
          open={isModelViewerOpen}
          onOpenChange={setIsModelViewerOpen}
          modelUrl={item.object_url}
          output_id={item.id}
          onModelDeleted={onRefresh}
          hideActions={true}
        />
      )}
      {isTextViewerOpen && (
        <TextViewer
          open={isTextViewerOpen}
          onOpenChange={setIsTextViewerOpen}
          fileUrl={item.object_url}
          output_id={item.id}
          onFileDeleted={onRefresh}
          hideActions={true}
        />
      )}
      {isUnknownFileOpen && (
        <UnknownFile
          open={isUnknownFileOpen}
          onOpenChange={setIsUnknownFileOpen}
          fileUrl={item.object_url}
          output_id={item.id}
          onFileDeleted={onRefresh}
          hideActions={true}
        />
      )}
    </>
  );
};
