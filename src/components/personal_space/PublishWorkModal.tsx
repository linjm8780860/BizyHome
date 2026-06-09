'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/common/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { TaskOutput } from '@/types/userspace';
import { creationsService } from '@/services/creationsService';
import EditIcon from '@/assets/images/work_square/edit.svg';
import LoadingIcon from '@/assets/images/work_square/loading.svg';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { restrictToParentElement } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Trash2, Loader2, Eye, Check } from 'lucide-react';
import { userspaceApi } from '@/services/userspaceService';
import { isImageFile, isVideoFile } from '@/utils/fileTypes';
import { getThumbnailUrl, getVideoSnapshotUrl } from '@/utils/utils';
import VTooltip from '@/components/pc/models/vTooltip';
import ImageViewer from '@/components/pc/models/ImageViewer';
import { cn } from '@/lib/utils';
import { showErrorToast } from '@/utils/toast';
import { useDirtySnapshot, useLeaveGuard } from '@/hooks/useLeaveGuard';
import Image from 'next/image';

interface SortableItemProps {
  id: number;
  output: TaskOutput;
  index: number;
  handleRemoveOutput: (id: number) => void;
}

function SortableItem({ id, output, index, handleRemoveOutput }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 'auto',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative aspect-square rounded-lg overflow-hidden border border-gray-800 group bg-slate-900',
        isDragging && 'opacity-50'
      )}
      {...attributes}
      {...listeners}
    >
      {isVideoFile(output.output_ext) ? (
        <video
          src={output.object_url}
          className="w-full h-full object-cover"
          preload="metadata"
          muted
          playsInline
          draggable={false}
        />
      ) : (
        <img
          src={getThumbnailUrl(output.object_url)}
          className="w-full h-full object-cover"
          alt=""
          draggable={false}
        />
      )}
      {index === 0 && (
        <div className="absolute top-2 left-2 bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded shadow-sm z-10 font-medium">
          作品封面
        </div>
      )}
      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-move">
        <Button
          variant="ghost"
          size="icon"
          className="absolute bottom-1 right-1 text-white hover:text-red-400"
          onClick={e => {
            e.stopPropagation();
            // 如果是在拖拽过程中，不要触发删除
            if (!isDragging) {
              handleRemoveOutput(output.id);
            }
          }}
          onPointerDown={e => {
            e.stopPropagation();
          }}
        >
          <Trash2 className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}

interface PublishWorkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialOutput?: TaskOutput;
  userId: string;
  onSuccess?: (publishedIds?: number[]) => void;
  mode?: 'create' | 'edit';
  creationId?: number;
}

const getPublishWorkLeaveGuardData = ({
  name,
  intro,
  isPublic,
  needFollowToUnlock,
  selectedOutputs,
}: {
  name: string;
  intro: string;
  isPublic: boolean;
  needFollowToUnlock: boolean;
  selectedOutputs: TaskOutput[];
}) => ({
  name,
  intro,
  isPublic,
  needFollowToUnlock,
  selectedOutputIds: selectedOutputs.map(output => output.id),
});

export default function PublishWorkModal({
  open,
  onOpenChange,
  initialOutput,
  userId,
  onSuccess,
  mode = 'create',
  creationId,
}: PublishWorkModalProps) {
  const [name, setName] = useState('');
  const [intro, setIntro] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [needFollowToUnlock, setNeedFollowToUnlock] = useState(false);
  const [selectedOutputs, setSelectedOutputs] = useState<TaskOutput[]>(
    initialOutput
      ? [initialOutput].filter(o => isImageFile(o.output_ext) || isVideoFile(o.output_ext))
      : []
  );
  const [currentTaskId, setCurrentTaskId] = useState<number | undefined>(initialOutput?.task_id);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // 选择更多作品的状态
  const [showPicker, setShowPicker] = useState(false);
  const [availableOutputs, setAvailableOutputs] = useState<TaskOutput[]>([]);
  const [isLoadingAvailable, setIsLoadingAvailable] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [previewOutput, setPreviewOutput] = useState<TaskOutput | null>(null);
  const leaveGuardData = useMemo(
    () =>
      getPublishWorkLeaveGuardData({ name, intro, isPublic, needFollowToUnlock, selectedOutputs }),
    [intro, isPublic, name, needFollowToUnlock, selectedOutputs]
  );
  const { isDirty, resetBaseline } = useDirtySnapshot(leaveGuardData, open);
  const { guardedClose, markSaved } = useLeaveGuard({
    enabled: open && isDirty && !isSubmitting && !isAiGenerating,
    confirmOptions: {
      className: 'z-[501]',
      overlayClassName: 'z-[500]',
    },
  });
  // Dnd Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSelectedOutputs(items => {
        const oldIndex = items.findIndex(item => item.id === active.id);
        const newIndex = items.findIndex(item => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      if (mode === 'create' && initialOutput) {
        const initialOutputs = [initialOutput].filter(
          o => isImageFile(o.output_ext) || isVideoFile(o.output_ext)
        );
        setName('');
        setIntro('');
        setIsPublic(true);
        setNeedFollowToUnlock(false);
        setSelectedOutputs(initialOutputs);
        setCurrentTaskId(initialOutput.task_id);
        resetBaseline(
          getPublishWorkLeaveGuardData({
            name: '',
            intro: '',
            isPublic: true,
            needFollowToUnlock: false,
            selectedOutputs: initialOutputs,
          })
        );
      } else if (mode === 'edit' && creationId) {
        // 先重置状态，避免显示上一次的数据
        setName('');
        setIntro('');
        setIsPublic(true);
        setNeedFollowToUnlock(false);
        setSelectedOutputs([]);
        setCurrentTaskId(undefined);
        fetchCreationDetails(creationId);
      } else {
        resetBaseline();
      }
    }
  }, [open, mode, creationId, initialOutput]);

  const fetchCreationDetails = async (id: number) => {
    try {
      const res = await creationsService.getCreationDetail(id);
      if (res.data) {
        setName(res.data.name);
        setIntro(res.data.intro || '');
        setIsPublic(res.data.public);
        setNeedFollowToUnlock(res.data.need_follow_to_unlock || false);
        if (res.data.task_id) {
          setCurrentTaskId(res.data.task_id);
        }
        const outputsFromDetail =
          res.data.objects?.map(
            (obj: any) =>
              ({
                id: obj.comfy_task_output_id,
                object_url: obj.key, // 假设 key 是完整 URL 或者能拼接
                output_ext: obj.ext,
                // ... 其他字段可能缺失
              }) as TaskOutput
          ) || [];
        const nextSelectedOutputs = outputsFromDetail.filter(
          o => isImageFile(o.output_ext) || isVideoFile(o.output_ext)
        );
        setSelectedOutputs(nextSelectedOutputs);
        resetBaseline(
          getPublishWorkLeaveGuardData({
            name: res.data.name,
            intro: res.data.intro || '',
            isPublic: res.data.public,
            needFollowToUnlock: res.data.need_follow_to_unlock || false,
            selectedOutputs: nextSelectedOutputs,
          })
        );
      }
    } catch (error) {
      console.error('Failed to fetch creation details:', error);
    }
  };

  const handlePublish = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        name,
        intro,
        public: isPublic,
        need_follow_to_unlock: needFollowToUnlock,
        comfy_task_output_ids: selectedOutputs.map(o => o.id).filter(id => id),
      };

      if (mode === 'edit' && creationId) {
        await creationsService.updateCreation(creationId, payload);
        toast({
          title: '更新成功',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 2000,
        });
      } else {
        await creationsService.publishCreation(payload);
        toast({
          title: '发布成功',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 2000,
        });
      }

      onSuccess?.(selectedOutputs.map(o => o.id));
      markSaved();
      resetBaseline();
      void guardedClose(() => onOpenChange(false), { bypass: true });
    } catch (error) {
      console.error('Operation failed:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAiGenerate = async () => {
    if (selectedOutputs.length === 0 || isAiGenerating) return;
    const firstOutput = selectedOutputs[0];
    if (!firstOutput?.object_url) return;

    setIsAiGenerating(true);
    try {
      const resData = await creationsService.visionText(firstOutput.object_url);

      console.log('Fetched creation details:', resData);
      if (resData.data.title) {
        setName(resData.data.title);
      }
      if (resData.data.intro) {
        setIntro(resData.data.intro);
      }
    } catch (error) {
      console.error('Failed to fetch AI-generated content:', error);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleRemoveOutput = (id: number) => {
    setSelectedOutputs(prev => prev.filter(o => o.id !== id));
  };

  const fetchAvailableOutputs = async (page = 1) => {
    if (!currentTaskId) return;

    setIsLoadingAvailable(true);
    try {
      const res = await userspaceApi.getTaskOutputs(userId, {
        task_id: currentTaskId,
        current: page,
        page_size: 100,
        type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'],
      });
      // 过滤出图片，且审核通过
      const filtered = (res.data?.outputs || []).filter(
        (o: TaskOutput) =>
          (isImageFile(o.output_ext) || isVideoFile(o.output_ext)) && o.audit_status === 2
      );

      if (page === 1) {
        setAvailableOutputs(filtered);
      } else {
        setAvailableOutputs(prev => [...prev, ...filtered]);
      }
      const total = res.data?.total || 0;
      const current = res.data?.current || page;
      const pageSize = res.data?.page_size || 100;
      const hasMoreData = total > current * pageSize;
      setHasMore(hasMoreData);
      setCurrentPage(page);
      if (hasMoreData && filtered.length === 0) {
        await fetchAvailableOutputs(page + 1);
      }
    } catch (error) {
      console.error('Fetch available outputs failed:', error);
    } finally {
      setIsLoadingAvailable(false);
    }
  };
  const handleOpenPicker = () => {
    if (!currentTaskId) {
      toast({ title: '无法获取任务信息' });
      return;
    }
    if (selectedOutputs.length >= 8) {
      showErrorToast('最多选择8个作品');
      return;
    }
    setIsLoadingAvailable(true);
    setAvailableOutputs([]);
    setShowPicker(true);
    setCurrentPage(1);
    setHasMore(true);
    fetchAvailableOutputs(1);
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (
      !isLoadingAvailable &&
      hasMore &&
      target.scrollHeight - target.scrollTop - target.clientHeight < 50
    ) {
      fetchAvailableOutputs(currentPage + 1);
    }
  };

  useEffect(() => {
    // 调试日志
    console.log('PublishWorkModal Pagination State:', { currentPage, hasMore, isLoadingAvailable });
  }, [currentPage, hasMore, isLoadingAvailable]);

  const handleToggleSelection = (output: TaskOutput) => {
    const isSelected = selectedOutputs.some(o => o.id === output.id);

    if (isSelected) {
      // 如果已选中，则移除
      setSelectedOutputs(prev => prev.filter(o => o.id !== output.id));
    } else {
      // 如果未选中，则添加
      if (selectedOutputs.length >= 8) {
        showErrorToast('最多选择8个作品');
        return;
      }
      setSelectedOutputs(prev => [...prev, output]);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        if (nextOpen) {
          onOpenChange(true);
          return;
        }
        void guardedClose(() => onOpenChange(false));
      }}
    >
      <DialogContent className="w-[600px] h-[90vh] bg-[#090b18] border-gray-800 text-white p-0 overflow-hidden flex flex-col">
        <DialogHeader className="p-6 pb-2 shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold">
              {mode === 'edit' ? '编辑作品' : '发布作品'}
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-6 scrollbar-hidden">
          {/* 选择作品部分 */}
          <div className="space-y-3">
            <div className="flex items-center gap-1">
              <span className="text-base font-medium">选择作品 ({selectedOutputs.length}/8)</span>
              <span className="text-red-500 font-bold">*</span>
            </div>

            <p className="text-xs text-gray-500">
              请勿上传涉及政治敏感、低俗色情、暴力血腥、侵权或违法内容的图片。
              <br />
              我们致力于营造健康、良好的交流环境，违规内容将被删除，情节严重者可能被封禁账号。
            </p>

            <div className="grid grid-cols-4 gap-3 pt-2">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
                modifiers={[restrictToParentElement]}
              >
                <SortableContext
                  items={selectedOutputs.map(o => o.id)}
                  strategy={rectSortingStrategy}
                >
                  {selectedOutputs.map((output, index) => (
                    <SortableItem
                      key={output.id}
                      id={output.id}
                      output={output}
                      index={index}
                      handleRemoveOutput={handleRemoveOutput}
                    />
                  ))}
                </SortableContext>
              </DndContext>

              {selectedOutputs.length < 8 && (
                <button
                  onClick={handleOpenPicker}
                  className="aspect-square rounded-lg border-2 border-dashed border-gray-800 hover:border-gray-600 flex items-center justify-center transition-colors bg-white/5 group"
                >
                  <Plus className="w-8 h-8 text-gray-500 group-hover:text-gray-300" />
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400">可拖拽调整图片顺序</p>
          </div>

          {/* 标题 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <span className="text-base font-medium">标题</span>
                <span className="text-red-500 font-bold">*</span>
              </div>
              {!selectedOutputs.some(o => isVideoFile(o.output_ext)) && (
                <button
                  className={cn(
                    'flex items-center gap-[4.5px] px-2 py-1 rounded-md bg-[rgba(30,41,59,0.7)] transition-colors',
                    selectedOutputs.length === 0 || isAiGenerating
                      ? 'opacity-40 cursor-not-allowed'
                      : 'hover:bg-[rgba(30,41,59,0.9)] cursor-pointer'
                  )}
                  disabled={selectedOutputs.length === 0 || isAiGenerating}
                  onClick={handleAiGenerate}
                >
                  {isAiGenerating ? (
                    <Image
                      src={LoadingIcon}
                      alt="Multiple Images"
                      width={16}
                      height={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Image src={EditIcon} alt="Multiple Images" width={12} height={13} />
                  )}
                  <span className="text-[#02F6F7] text-xs font-normal leading-[18px]">
                    {isAiGenerating ? '生成中' : 'AI生成'}
                  </span>
                </button>
              )}
            </div>
            <div className="relative">
              <Input
                placeholder="起个好的标题可以增加曝光率哦~"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={50}
                className="bg-white/5 border-gray-800 focus:border-purple-600 h-12 text-base placeholder:text-sm pr-16"
              />
              <span className="absolute bottom-4 right-3 text-xs text-gray-500">
                {name.length}/50
              </span>
            </div>
          </div>

          {/* 作品简介 */}
          <div className="space-y-2">
            <div className="flex items-center gap-1">
              <span className="text-base font-medium">作品简介</span>
            </div>
            <div className="relative">
              <Textarea
                placeholder="分享一下你的创作灵感吧~"
                value={intro}
                onChange={e => setIntro(e.target.value)}
                maxLength={1500}
                className="bg-white/5 border-gray-800 focus:border-purple-600 h-32 resize-none text-base placeholder:text-sm scrollbar-custom"
              />
              <span className="absolute bottom-3 right-3 text-xs text-gray-500">
                {intro.length}/1500
              </span>
            </div>
          </div>
          {/* 同款解锁 */}
          <div className="flex items-center gap-3 py-2">
            <div
              className={`w-12 h-6 rounded-full cursor-pointer flex items-center transition-colors duration-200 ${
                needFollowToUnlock ? 'bg-purple-600' : 'bg-gray-600'
              }`}
              onClick={() => setNeedFollowToUnlock(!needFollowToUnlock)}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${
                  needFollowToUnlock ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </div>
            <span className="text-base">关注解锁</span>
            <span className="font-sans text-[12px] font-medium leading-[14px] text-slate-400">
              开启后，需要关注作者才可生成同款
            </span>
          </div>

          {/* 公开可见 */}
          <div className="flex items-center gap-3 py-2">
            <div
              className={`w-12 h-6 rounded-full cursor-pointer flex items-center transition-colors duration-200 ${
                isPublic ? 'bg-purple-600' : 'bg-gray-600'
              }`}
              onClick={() => setIsPublic(!isPublic)}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${
                  isPublic ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </div>
            <span className="text-base">公开可见</span>
          </div>
        </div>

        <div className="p-6 pt-2 flex justify-center shrink-0">
          <VTooltip
            content={!name.trim() ? '请输入标题' : '请至少选择一个作品'}
            disabled={
              !(!name.trim() || selectedOutputs.length === 0) || isSubmitting || isAiGenerating
            }
            delayDuration={0}
          >
            <span className="w-2/3 cursor-not-allowed">
              <Button
                className="w-full h-12 bg-[#6E29F6] hover:bg-[#5a21cc] text-white text-base font-medium rounded-xl disabled:opacity-50 disabled:pointer-events-none"
                onClick={handlePublish}
                disabled={
                  isSubmitting || isAiGenerating || !name.trim() || selectedOutputs.length === 0
                }
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2 justify-center">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {mode === 'edit' ? '正在更新...' : '正在发布...'}
                  </div>
                ) : mode === 'edit' ? (
                  '更新'
                ) : (
                  '发布'
                )}
              </Button>
            </span>
          </VTooltip>
        </div>

        {/* 作品选择列表弹窗 */}
        <Dialog open={showPicker} onOpenChange={setShowPicker}>
          <DialogContent className="max-w-[500px] bg-[#1a1c2e] border-gray-800 text-white p-6">
            <DialogHeader>
              <DialogTitle>选择同任务作品</DialogTitle>
            </DialogHeader>

            <div
              className="mt-4 h-[60vh] overflow-y-auto pr-2 scrollbar-custom"
              onScroll={handleScroll}
            >
              {isLoadingAvailable && availableOutputs.length === 0 ? (
                <div className="flex justify-center items-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                </div>
              ) : availableOutputs.length === 0 ? (
                <div className="text-center py-20 text-gray-500">暂无更多可选作品</div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {availableOutputs.map(output => {
                    const isSelected = selectedOutputs.some(o => o.id === output.id);
                    return (
                      <div
                        key={output.id}
                        className={`relative aspect-square rounded-lg overflow-hidden border cursor-pointer transition-colors group bg-slate-900 ${
                          isSelected
                            ? 'border-purple-600'
                            : 'border-gray-800 hover:border-purple-600'
                        }`}
                        onClick={() => handleToggleSelection(output)}
                      >
                        {isVideoFile(output.output_ext) ? (
                          <img
                            src={getVideoSnapshotUrl(output.object_url)}
                            className="w-full h-full object-cover"
                            alt=""
                          />
                        ) : (
                          <img
                            src={getThumbnailUrl(output.object_url)}
                            className="w-full h-full object-cover"
                            alt=""
                          />
                        )}
                        <div
                          className={`absolute inset-0 transition-colors ${isSelected ? 'bg-black/40' : 'bg-black/20 group-hover:bg-transparent'}`}
                        />

                        {/* Checkbox */}
                        <div className="absolute top-2 right-2 z-10">
                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'bg-purple-600 border-purple-600'
                                : 'border-white/70 bg-black/20 group-hover:border-white'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                          </div>
                        </div>

                        {/* 右下角的预览按钮 */}
                        <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <div
                            className="bg-black/40 hover:bg-black/60 rounded-full p-2 text-white backdrop-blur-sm cursor-pointer"
                            onClick={e => {
                              e.stopPropagation();
                              setPreviewOutput(output);
                            }}
                          >
                            <Eye className="w-5 h-5" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {isLoadingAvailable && availableOutputs.length > 0 && (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                </div>
              )}
            </div>

            <div className="mt-6">
              <Button
                variant="outline"
                className="w-full border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                onClick={() => setShowPicker(false)}
              >
                关闭
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        {/* 图片预览弹窗 */}
        {previewOutput && (
          <ImageViewer
            open={!!previewOutput}
            onOpenChange={open => !open && setPreviewOutput(null)}
            imageUrl={previewOutput.object_url}
            imageUrls={[previewOutput.object_url]}
            initialIndex={0}
            hideActions={true}
            ouput_id={previewOutput.id}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
