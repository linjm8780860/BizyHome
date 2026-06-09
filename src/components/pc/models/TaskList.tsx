'use client';

import { useEffect, useRef, useCallback, forwardRef, useImperativeHandle, useState } from 'react';
import { Trash2, X, Pause, LoaderCircle, AlertCircle, Download } from 'lucide-react';
import TaskListImage from './TaskListImage';
import { vConfirm } from '@/components/vConfirm';
import { useTaskStore, type TaskItem } from '@/store/taskStore';
import VTooltip from './vTooltip';
import { useErrorTour } from '@/hooks/useErrorToor';
import { TOUR_STEP_IDS } from '@/lib/tour-constants';
import { downloadFilesAsZip } from '@/utils/batchDownload';
import { Progress } from '@/components/pc/models/progress';
import { useErrorTourStore } from '@/store/errorToorStore';
import { useToast } from '@/components/ui/use-toast';
import {
  isBalanceInsufficientErrorText,
  promptBalanceInsufficientTopup,
} from '@/utils/balanceInsufficient';

export interface TaskListRef {
  resetScroll: () => void;
}

const TaskList = forwardRef<
  TaskListRef,
  { type?: 'WEBAPP' | 'ONLINE_COMFYUI'; isExportMode?: boolean; isEditWorkflowMode?: boolean }
>(({ type, isExportMode, isEditWorkflowMode }, ref) => {
  const {
    tasksList,
    selectedStatuses,
    hasMore,
    loading,
    getData,
    loadMoreTasks,
    cancelTask,
    interruptTask,
    removeTask,
    setType,
    setTasksList,
    setCoverImageUrl,
    setCurrentPage,
    setHasMore,
  } = useTaskStore();
  const { postMessage } = useTaskStore();
  const observer = useRef<IntersectionObserver | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [downloadingTaskId, setDownloadingTaskId] = useState<string | null>(null);
  const { toast } = useToast();

  // Tour 相关状态
  const [tourTargetTaskId, setTourTargetTaskId] = useState<string | null>(null);
  const { triggerTour } = useErrorTour({
    selectorId: tourTargetTaskId ? `${TOUR_STEP_IDS.TASK_FAILED_LABEL}-${tourTargetTaskId}` : '',
    enabled: !!tourTargetTaskId,
  });
  const toorContent = () => {
    return (
      <>
        <div>
          <h3 className="font-semibold mb-2 text-white text-center">当前任务执行失败</h3>
          <p className="text-sm text-gray-200">鼠标移动到此处查看该任务完整错误信息</p>
        </div>
      </>
    );
  };
  // 是否点击了运行
  const { isTriggeredByRun, setIsTriggeredByRun, setErrorTourContent, markAsShown } =
    useErrorTourStore();

  // 从 localStorage 读取是否已经展示过一次
  const getHasShownOnceFromStorage = () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('errorTourShownOnce') === 'true';
  };

  const preparingStatusMap = {
    load_start: ({ node_name }: { node_name: string }) => {
      return (
        <span>
          正在同步<strong>{node_name}</strong>的模型文件...
        </span>
      );
    },
    load_end: ({ node_name }: { node_name: string }) => {
      return (
        <span>
          <strong>{node_name}</strong>的模型文件同步完成
        </span>
      );
    },
    prompt_id: () => {
      return `完成工作流的基本校验`;
    },
  };

  // 暴露重置滚动位置的方法给父组件
  useImperativeHandle(ref, () => ({
    resetScroll: () => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    },
  }));

  const lastTaskElementRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasMore) {
          loadMoreTasks(type ? [type] : undefined);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore, loadMoreTasks, type, tasksList.length]
  );

  const calculateRunningTime = (runningAt: string): number => {
    if (!runningAt) {
      return 0;
    }
    const runningTime = new Date(runningAt.replace(' ', 'T'));
    const diffMs = currentTime.getTime() - runningTime.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    return diffSeconds > 0 ? diffSeconds : 0;
  };
  const formatSeconds = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDays = (expired_at: string) => {
    const expiredDate = new Date(expired_at);
    const now = new Date();
    const diffTime = expiredDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 0) {
      return `${diffDays}天后过期`;
    } else {
      return '已过期';
    }
  };

  const dropdownRef = useRef<HTMLDivElement>(null);
  const prevTypeRef = useRef<string | undefined>(type);
  const taskStatusRef = useRef<Map<number, TaskItem['status']>>(new Map());

  useEffect(() => {
    // 如果传入了 type 参数，先设置到 store 中
    if (type) {
      setType([type]);
    }

    const typeChanged = prevTypeRef.current !== type;
    if (typeChanged) {
      prevTypeRef.current = type;
      if (type) {
        setTasksList([]);
      }
    }

    setCurrentPage(1);
    setHasMore(true);

    getData(1, false, type ? [type] : undefined);
  }, [selectedStatuses, getData, type, setType, setTasksList, setCurrentPage, setHasMore]);

  // 添加调试代码检查重复的任务ID
  useEffect(() => {
    const taskIds = tasksList.map(task => task.id);
    const uniqueTaskIds = new Set(taskIds);

    if (taskIds.length !== uniqueTaskIds.size) {
      console.warn('发现重复的任务ID:', taskIds);
      const duplicates = taskIds.filter((id, index) => taskIds.indexOf(id) !== index);
      console.warn('重复的ID列表:', [...new Set(duplicates)]);

      // 显示重复任务的详细信息
      duplicates.forEach(duplicateId => {
        const duplicateTasks = tasksList.filter(task => task.id === duplicateId);
        console.warn(`ID ${duplicateId} 的重复任务:`, duplicateTasks);
      });
    }
  }, [tasksList]);

  // 添加点击外部关闭下拉菜单的事件监听
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        const dropdown = document.getElementById('status-dropdown');
        if (dropdown && !dropdown.classList.contains('hidden')) {
          dropdown.classList.add('hidden');
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const runningTasks = tasksList.filter(task => task.status === 'Running');

    // 只有存在运行中的任务时才启动定时器
    if (runningTasks.length === 0) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, [tasksList]);

  // 监听任务列表变化，检测第一个任务是否失败并触发tour
  useEffect(() => {
    setErrorTourContent(toorContent());
    if (!isTriggeredByRun) {
      return;
    }
    const firstTask = tasksList[0];
    if (firstTask && firstTask.status === 'Failed' && !getHasShownOnceFromStorage()) {
      setTourTargetTaskId(String(firstTask.id));
      setTimeout(() => {
        triggerTour();
        markAsShown(); // 标记已展示过一次
        setIsTriggeredByRun(false);
      }, 100);
    } else {
      setTourTargetTaskId(null);
    }
  }, [tasksList, triggerTour, tourTargetTaskId]);

  // 仅依赖列表：create 返回的 task_id 出现在列表后，状态从非失败→失败且 outputs 为余额不足时弹一次窗；同一次更新内多任务失败也只弹一次
  useEffect(() => {
    const prev = taskStatusRef.current;
    let shouldPrompt = false;
    for (const task of tasksList) {
      const id = task.id;
      const before = prev.get(id);
      const outputs = task.outputs || [];
      const hasBalanceErr = outputs.some((o: { error_msg?: string }) =>
        isBalanceInsufficientErrorText(o?.error_msg)
      );
      if (
        before !== undefined &&
        before !== 'Failed' &&
        task.status === 'Failed' &&
        hasBalanceErr
      ) {
        shouldPrompt = true;
      }
      prev.set(id, task.status);
    }
    if (shouldPrompt) {
      void promptBalanceInsufficientTopup();
    }
  }, [tasksList]);

  const statusMap = (task: any) => {
    const maps = {
      Running: (
        <span className="bg-blue-400 text-xs px-2 py-0.5 rounded text-white mr-1">生成中</span>
      ),
      Queuing: (
        <span className="bg-gray-400 text-xs px-1 py-0.5 rounded text-white mr-1">
          排队中
          {task.queue_info?.queue_count != null && task.queue_info.queue_count > 0
            ? `（还剩${task.queue_info.queue_count}位）`
            : ''}
        </span>
      ),
      Pending: (
        <span className="bg-teal-700 text-xs px-1 py-0.5 rounded text-white mr-1">准备中</span>
      ),
      Preparing: (
        <span className="bg-teal-700 text-xs px-1 py-0.5 rounded text-white mr-1">准备中</span>
      ),
      Success: (
        <span className="bg-emerald-400 text-xs px-2 py-0.5 rounded text-white mr-1">完成</span>
      ),
      Failed: (
        <VTooltip content={task.outputs?.find((output: any) => output?.error_msg)?.error_msg}>
          <span
            id={`${TOUR_STEP_IDS.TASK_FAILED_LABEL}-${task.id}`}
            className="bg-red-600 text-xs px-2 py-0.5 rounded text-white mr-1 cursor-pointer"
          >
            失败
          </span>
        </VTooltip>
      ),
    };
    return maps[task.status as keyof typeof maps];
  };

  const handleCancelTask = async (taskId: string, index: number) => {
    const isConfirm = await vConfirm('确定要取消该任务吗？', {
      // confirmText: '取消',
      cancelText: '再想想',
      confirmColor: 'bg-red-600',
    });
    if (!isConfirm) return;
    await cancelTask(taskId, index);
  };

  const handleInterruptTask = async (taskId: string, index: number) => {
    const isConfirm = await vConfirm('确定要中断该任务吗？', {
      // confirmText: '中断',
      cancelText: '再想想',
      confirmColor: 'bg-red-600',
    });
    if (!isConfirm) return;
    await interruptTask(taskId, index);
  };

  const handleRemoveTask = async (taskId: string, index: number) => {
    const isConfirm = await vConfirm('确定要删除该任务吗？', {
      // confirmText: '删除',
      cancelText: '再想想',
      confirmColor: 'bg-red-600',
    });
    if (!isConfirm) return;
    await removeTask(taskId, index);
  };

  const handleErrorMsgClick = async (errorMsgUrl: string) => {
    try {
      const response = await fetch(errorMsgUrl);
      const jsonData = await response.json();
      postMessage('openCustomErrorUseJsonData', jsonData.data);
    } catch (error) {
      console.error('获取错误信息失败:', error);
    }
  };

  const getDownloadableOutputs = (task: any) => {
    return (task.outputs || []).filter(
      (output: any) => output?.object_url && output?.error_type === 'NOT_ERROR'
    );
  };

  const getOutputFileExtension = (output: any) => {
    if (output?.output_ext) {
      return String(output.output_ext).toLowerCase();
    }
    try {
      const pathname = new URL(output.object_url).pathname;
      const maybeExt = pathname.split('.').pop();
      return maybeExt ? maybeExt.toLowerCase() : 'bin';
    } catch {
      return 'bin';
    }
  };

  const handleBatchDownload = async (task: any) => {
    const downloadableOutputs = getDownloadableOutputs(task);
    if (downloadableOutputs.length <= 1) return;

    const taskId = String(task.id);
    setDownloadingTaskId(taskId);
    try {
      const files = downloadableOutputs.map((output: any, index: number) => {
        const ext = getOutputFileExtension(output);
        return {
          url: output.object_url,
          filename: `task_${taskId}_${index + 1}.${ext}`,
        };
      });
      await downloadFilesAsZip(files, `${task.draft_name}.zip`);
    } catch (error) {
      console.error('批量下载失败:', error);
    } finally {
      setDownloadingTaskId(null);
    }
  };

  // 渲染任务操作按钮
  const renderActionButton = (status: string, taskId: string, index: number) => {
    if (status === 'Running' || status === 'Preparing') {
      return (
        <Pause
          className="w-4 h-4 cursor-pointer text-slate-400 hover:text-white"
          onClick={() => handleInterruptTask(taskId, index)}
        />
      );
    } else if (status === 'Queuing') {
      return (
        <X
          className="w-4 h-4 cursor-pointer text-slate-400 hover:text-white"
          onClick={() => handleCancelTask(taskId, index)}
        />
      );
    } else {
      return (
        <Trash2
          className="w-4 h-4 cursor-pointer text-slate-400 hover:text-white"
          onClick={() => handleRemoveTask(taskId, index)}
        />
      );
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div
        className="flex flex-col gap-3 overflow-y-auto mt-3 flex-1 pr-3 scrollbar-custom"
        ref={scrollContainerRef}
      >
        {tasksList.map((task, index) => (
          <div
            key={`${task.id}-${index}-${task.created_at}`}
            ref={index === tasksList.length - 1 ? lastTaskElementRef : null}
            className="bg-[#0e172a] border border-[#3a4052] rounded-lg p-3 flex flex-col gap-1 relative"
          >
            <div className="flex items-center gap-2">
              <span className="font-semibold flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                {task.draft_name}
              </span>

              {renderActionButton(task.status, String(task.id), index)}
            </div>
            <div className="text-xs text-gray-500 break-all flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {statusMap(task)}
                ID:
                <span
                  className="cursor-pointer hover:text-violet-400 transition-colors"
                  title="点击复制 ID"
                  onClick={() => {
                    navigator.clipboard.writeText(String(task.id));
                    toast({
                      title: '复制成功',
                      className: 'bg-green-500/60 text-white border-green-600',
                      duration: 1000,
                    });
                  }}
                >
                  {task.id}
                </span>
              </div>
              {getDownloadableOutputs(task).length > 1 && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[11px] text-gray-300 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handleBatchDownload(task)}
                  disabled={downloadingTaskId === String(task.id)}
                >
                  <Download className="w-3 h-3" />
                  {downloadingTaskId === String(task.id) ? '下载中...' : '批量下载'}
                </button>
              )}
            </div>

            {task.status === 'Preparing' && (
              <div className="text-xs text-gray-800 flex items-center gap-1">
                <LoaderCircle className="w-4 h-4 text-white animate-spin" />
                <span className="text-white animate-pulse">
                  {task.preparingData && task.preparingData.type
                    ? preparingStatusMap[
                        task.preparingData.type as keyof typeof preparingStatusMap
                      ](task.preparingData.data)
                    : '环境正在准备中...'}
                </span>
              </div>
            )}
            {task.status === 'Running' && task.progress_info && (
              <Progress
                value={
                  task.progress_info.total > 0
                    ? (task.progress_info.progress / task.progress_info.total) * 100
                    : 0
                }
                className="w-full"
              />
            )}
            {task.status !== 'Running' ? (
              <div className="text-xs text-gray-400 relative">
                {task.created_at}
                {task.outputs?.[0]?.error_msg_url && task.type !== 'WEBAPP' && (
                  <AlertCircle
                    className="w-4 h-4 text-red-500 cursor-pointer hover:text-red-600 inline-block absolute top-0 right-0"
                    onClick={() => {
                      const errorUrl = task.outputs?.[0]?.error_msg_url;
                      if (errorUrl) {
                        handleErrorMsgClick(errorUrl);
                      }
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="text-xs text-green-500">
                运行中: {formatSeconds(calculateRunningTime(task.running_at || ''))}
              </div>
            )}

            <div className="flex items-center gap-1 justify-between">
              {task.cost_times?.inference_cost_time && (
                <div>
                  {task.cost_times.real_cpu_cost_time ||
                  task.cost_times.real_gpu_cost_time ||
                  task.cost_times.real_bizyair_cost_time ? (
                    <VTooltip
                      content={
                        <div>
                          {task.cost_times.real_cpu_cost_time && (
                            <div className="flex items-center gap-1">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              CPU: {(task.cost_times.real_cpu_cost_time / 1000).toFixed(2)}s
                            </div>
                          )}
                          {task.cost_times.real_gpu_cost_time && (
                            <div className="flex items-center gap-1">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              GPU: {(task.cost_times.real_gpu_cost_time / 1000).toFixed(2)}s
                            </div>
                          )}
                          {task.cost_times.real_bizyair_cost_time && (
                            <div className="flex items-center gap-1">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              BizyAir: {(task.cost_times.real_bizyair_cost_time / 1000).toFixed(2)}s
                            </div>
                          )}
                        </div>
                      }
                    >
                      <div className="text-xs text-gray-400">
                        运行时长: {formatSeconds(task.cost_times.inference_cost_time / 1000)}
                      </div>
                    </VTooltip>
                  ) : (
                    <div className="text-xs text-gray-400">
                      运行时长: {formatSeconds(task.cost_times.inference_cost_time / 1000)}
                    </div>
                  )}
                </div>
              )}
              {task.expired_at && (
                <div className="text-xs text-gray-400">{formatDays(task.expired_at)}</div>
              )}
            </div>

            {task.outputs && task.outputs.length > 0 && (
              <TaskListImage
                urlArray={task.outputs}
                webAppId={task.web_app_id ? String(task.web_app_id) : undefined}
                isExportMode={isExportMode}
                isEditWorkflowMode={isEditWorkflowMode}
                setCoverImageUrl={setCoverImageUrl}
                taskId={task.id}
                onCancel={() => {
                  getData(1, true);
                }}
              />
            )}
          </div>
        ))}
        {loading && <div className="py-4 text-center text-gray-400 text-sm">加载中...</div>}
        {!hasMore && tasksList.length > 0 && (
          <div className="py-4 text-center text-gray-400 text-sm">没有更多数据了</div>
        )}
        {tasksList.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <p className="text-center text-gray-400 text-sm">没有数据</p>
          </div>
        )}
      </div>
    </div>
  );
});

TaskList.displayName = 'TaskList';

export default TaskList;
