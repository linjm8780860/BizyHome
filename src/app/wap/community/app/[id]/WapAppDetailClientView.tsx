'use client';

import Cookies from 'js-cookie';
import { AnimatePresence, motion } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Download,
  Info,
  ListChecks,
  Loader2,
  Pause,
  Play,
  Settings2,
  Star,
  ThumbsUp,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import WidgetRenderer from '@/components/common/widgets/WidgetRenderer';
import MarkdownEditor from '@/components/common/markdown/Index';
import WapCreationDetail from '@/app/wap/creation/components/WapCreationDetail';
import { WebSocketClient } from '@/utils/socket';
import { clientFetch } from '@/utils/clientFetch';
import { downloadUrlAsFile } from '@/utils/batchDownload';
import { canParseJson, formatCoinAmount } from '@/lib/utils';
import {
  isBalanceInsufficientErrorText,
  isBalanceInsufficientPayload,
} from '@/utils/balanceInsufficient';
import { isLoginPermit, toComfyui, uuid25 } from '@/utils/utils';
import { showErrorToast } from '@/utils/toast';
import { parseModelOptions, findDisplayNameByVersionId } from '@/utils/modelOptions';
import { normalizeInputNodes } from '@/utils/webapp';
import { useTaskStore, TaskItem } from '@/store/taskStore';
import { useQueueStore } from '@/store/queueStore';
import { useUserStore } from '@/store/userStore';
import { updateTaskStatus } from '@/utils/task';
import type { WebAppDetailData } from '@/types/webapp';
import {
  buildDownloadFilename,
  getAppDetailErrorMessage,
  getTaskActionMeta,
  getTaskStatusBadgeClass,
  getUploadStatusValue,
  formatStatus,
  isPreviewableMedia,
  isVideoUrl,
  MediaFrame,
  previewMotionVariants,
  processImageUrl,
  Sheet,
  TaskOutputPreview,
  type ActionPromptState,
  type PreviewState,
  type PreviewSwipeState,
  type TaskActionType,
  type TaskMediaPreviewState,
} from './WapAppDetailClientParts';

interface CreateTaskResponse {
  code: number;
  message: string;
  status: boolean;
  data: {
    task_id: number;
    ws_url: string;
    task_status: string;
    client_id: string;
  };
}

export interface AppDetailError {
  status?: number;
  code?: number | string;
  message?: string;
}

interface WapAppDetailClientProps {
  id: string;
  initialDetailData: WebAppDetailData | null;
  initialInputValues?: any[];
  initialError?: AppDetailError;
  children?: React.ReactNode;
}

const WEBAPP_TASK_TYPE = ['WEBAPP'] as const;

export default function WapAppDetailClient({
  id,
  initialDetailData,
  initialInputValues = [],
  initialError,
  children,
}: WapAppDetailClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [detailData, setDetailData] = useState<WebAppDetailData | null>(initialDetailData);
  const [inputValues, setInputValues] = useState<any[]>(initialInputValues);
  const [loading, setLoading] = useState(!initialDetailData && !initialError);
  const [pageErrorMessage, setPageErrorMessage] = useState(initialError?.message || '');
  const [isForked, setIsForked] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [previewResult, setPreviewResult] = useState<PreviewState>('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isAnyUploading, setIsAnyUploading] = useState(false);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const [actionPrompt, setActionPrompt] = useState<ActionPromptState | null>(null);
  const [taskPreview, setTaskPreview] = useState<TaskMediaPreviewState | null>(null);
  const [taskPreviewDirection, setTaskPreviewDirection] = useState(1);
  const [previewDownloading, setPreviewDownloading] = useState(false);
  const currentTaskIdRef = useRef<number | null>(null);
  const socketRef = useRef<WebSocketClient | null>(null);
  const taskSocketsRef = useRef<Set<WebSocketClient>>(new Set());
  const previewSurfaceRef = useRef<HTMLDivElement | null>(null);
  const previewSwipeRef = useRef<PreviewSwipeState>({
    isTracking: false,
    startX: 0,
    startY: 0,
    deltaX: 0,
    deltaY: 0,
    axisLock: null,
  });
  const creationDetailId = searchParams?.get('creationId');
  const sourceCreationId = searchParams?.get('creation_id');

  const { fetchDictData, dictData } = useUserStore();
  const {
    tasksList,
    loading: tasksLoading,
    getData,
    loadMoreTasks,
    selectedStatuses,
    toggleStatus,
    cancelTask,
    interruptTask,
    removeTask,
  } = useTaskStore();
  const {
    queueData,
    getSelection,
    selectShareQueue,
    selectOnDemandQueue,
    toggleAutoMode,
    loadFromStorage,
    fetchQueueData,
    initializeQueue,
    getValidBackendId,
  } = useQueueStore();

  const selection = getSelection('WEBAPP');
  const activeQueueData = queueData.WEBAPP;
  const shareList = activeQueueData?.share || [];
  const onDemandList = activeQueueData?.on_demand || [];

  const isFromMyFork = (detailData?.parent_id ?? 0) > 0;
  const shouldHideFloatingRunBar =
    paramsOpen ||
    tasksOpen ||
    Boolean(actionPrompt) ||
    Boolean(creationDetailId) ||
    Boolean(taskPreview);
  const shouldLockViewport = shouldHideFloatingRunBar;
  const currentPreviewItem = taskPreview?.items?.[taskPreview.index] || '';
  const isCurrentPreviewVideo = currentPreviewItem ? isVideoUrl(currentPreviewItem) : false;

  const closeActionPrompt = useCallback(() => {
    setActionPrompt(null);
  }, []);

  const closeTaskPreview = useCallback(() => {
    setTaskPreview(null);
  }, []);

  const runTaskAction = useCallback(
    async (task: TaskItem, index: number, action: TaskActionType) => {
      try {
        if (action === 'interrupt') {
          await interruptTask(String(task.id), index);
          return;
        }

        if (action === 'cancel') {
          await cancelTask(String(task.id), index);
          return;
        }

        await removeTask(String(task.id), index);
      } catch (error: any) {
        showErrorToast(error?.message || '任务操作失败，请稍后重试');
      }
    },
    [cancelTask, interruptTask, removeTask]
  );

  const openTaskActionPrompt = useCallback(
    (task: TaskItem, index: number) => {
      const meta = getTaskActionMeta(task.status);
      setActionPrompt({
        title: meta.promptTitle,
        message: (
          <div className="space-y-2 text-sm leading-relaxed text-slate-300">
            <p>{meta.promptMessage}</p>
            <p className="text-slate-400">
              任务 ID {task.id}
              {task.draft_name ? ` · ${task.draft_name}` : ''}
            </p>
          </div>
        ),
        confirmText: meta.confirmText,
        cancelText: '再想想',
        confirmTone: 'danger',
        onConfirm: () => runTaskAction(task, index, meta.type),
      });
    },
    [runTaskAction]
  );

  const openBalancePrompt = useCallback(
    (message?: string) => {
      setActionPrompt({
        title: 'BZ 币不足',
        message: (
          <div className="space-y-2 text-sm leading-relaxed text-slate-300">
            <p>{message || '当前 BZ 币余额不足，本次运行无法继续。'}</p>
            <p className="text-slate-400">充值完成后回到这里，就可以继续运行这个应用。</p>
          </div>
        ),
        confirmText: '去充值',
        cancelText: '稍后再说',
        onConfirm: () => router.push('/wap/user/topup'),
      });
    },
    [router]
  );

  const openQueueLimitPrompt = useCallback((message?: string) => {
    setActionPrompt({
      title: '排队已满',
      message: (
        <div className="space-y-2 text-sm leading-relaxed text-slate-300">
          <p>{message || '当前排队任务数已达上限，请稍后再试。'}</p>
          <p className="text-slate-400">移动端暂未接入会员开通流程，开通会员请前往桌面端处理。</p>
        </div>
      ),
      confirmText: '知道了',
      showCancel: false,
    });
  }, []);

  const openTaskPreview = useCallback((items: string[], index: number, title?: string) => {
    setTaskPreviewDirection(0);
    setTaskPreview({
      items,
      index,
      title,
    });
  }, []);

  const moveTaskPreview = useCallback((direction: 'prev' | 'next') => {
    setTaskPreviewDirection(direction === 'next' ? 1 : -1);
    setTaskPreview(prev => {
      if (!prev) return prev;
      const nextIndex =
        direction === 'prev'
          ? Math.max(0, prev.index - 1)
          : Math.min(prev.items.length - 1, prev.index + 1);
      if (nextIndex === prev.index) return prev;
      return {
        ...prev,
        index: nextIndex,
      };
    });
  }, []);

  const handleDownloadPreview = useCallback(async () => {
    if (!taskPreview) return;
    const currentUrl = taskPreview.items[taskPreview.index];
    if (!currentUrl || previewDownloading) return;

    setPreviewDownloading(true);
    try {
      await downloadUrlAsFile(
        currentUrl,
        buildDownloadFilename(currentUrl, taskPreview.title || 'output', taskPreview.index)
      );
    } catch {
      showErrorToast('下载失败，请重试');
    } finally {
      setPreviewDownloading(false);
    }
  }, [previewDownloading, taskPreview]);

  useEffect(() => {
    setIsForked(isFromMyFork ? detailData?.forked !== false : detailData?.forked === true);
  }, [detailData, isFromMyFork]);

  useEffect(() => {
    setIsLiked(detailData?.liked === true);
  }, [detailData]);

  useEffect(() => {
    if (!shouldLockViewport) return;

    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyPosition = body.style.position;
    const previousBodyTop = body.style.top;
    const previousBodyWidth = body.style.width;
    const previousHtmlOverscroll = html.style.overscrollBehavior;

    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    html.style.overscrollBehavior = 'none';

    return () => {
      body.style.overflow = previousBodyOverflow;
      body.style.position = previousBodyPosition;
      body.style.top = previousBodyTop;
      body.style.width = previousBodyWidth;
      html.style.overscrollBehavior = previousHtmlOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [shouldLockViewport]);

  useEffect(() => {
    const previewSurface = previewSurfaceRef.current;
    const currentItem = currentPreviewItem;

    if (!previewSurface || !taskPreview || !currentItem || isCurrentPreviewVideo) {
      return;
    }

    const swipeState = previewSwipeRef.current;
    const resetSwipeState = () => {
      swipeState.isTracking = false;
      swipeState.startX = 0;
      swipeState.startY = 0;
      swipeState.deltaX = 0;
      swipeState.deltaY = 0;
      swipeState.axisLock = null;
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        resetSwipeState();
        return;
      }

      const touch = event.touches[0];
      swipeState.isTracking = true;
      swipeState.startX = touch.clientX;
      swipeState.startY = touch.clientY;
      swipeState.deltaX = 0;
      swipeState.deltaY = 0;
      swipeState.axisLock = null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!swipeState.isTracking || event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];
      swipeState.deltaX = touch.clientX - swipeState.startX;
      swipeState.deltaY = touch.clientY - swipeState.startY;

      if (!swipeState.axisLock) {
        const absX = Math.abs(swipeState.deltaX);
        const absY = Math.abs(swipeState.deltaY);
        if (absX < 8 && absY < 8) return;
        swipeState.axisLock = absX > absY ? 'x' : 'y';
      }

      if (swipeState.axisLock === 'x') {
        event.preventDefault();
      }
    };

    const handleTouchEnd = () => {
      if (!swipeState.isTracking) {
        resetSwipeState();
        return;
      }

      const absX = Math.abs(swipeState.deltaX);
      const absY = Math.abs(swipeState.deltaY);

      if (swipeState.axisLock === 'x' && absX > 56 && absX > absY * 1.15) {
        if (swipeState.deltaX < 0 && taskPreview.index < taskPreview.items.length - 1) {
          moveTaskPreview('next');
        } else if (swipeState.deltaX > 0 && taskPreview.index > 0) {
          moveTaskPreview('prev');
        }
      }

      resetSwipeState();
    };

    previewSurface.addEventListener('touchstart', handleTouchStart, { passive: true });
    previewSurface.addEventListener('touchmove', handleTouchMove, { passive: false });
    previewSurface.addEventListener('touchend', handleTouchEnd);
    previewSurface.addEventListener('touchcancel', resetSwipeState);

    return () => {
      previewSurface.removeEventListener('touchstart', handleTouchStart);
      previewSurface.removeEventListener('touchmove', handleTouchMove);
      previewSurface.removeEventListener('touchend', handleTouchEnd);
      previewSurface.removeEventListener('touchcancel', resetSwipeState);
      resetSwipeState();
    };
  }, [currentPreviewItem, isCurrentPreviewVideo, moveTaskPreview, taskPreview]);

  const tagname = useCallback(
    (tagId: string) => {
      const tag = dictData?.tags?.find((item: any) => item.id === tagId);
      return tag?.label || tagId;
    },
    [dictData]
  );

  const getTaskDetailFromStore = (taskId: string | number) => {
    const id = typeof taskId === 'string' ? Number.parseInt(taskId, 10) : taskId;
    if (!Number.isFinite(id) || id <= 0) return null;

    const state = useTaskStore.getState();
    return state.tasksList.find((item: TaskItem) => item.id === id) || null;
  };

  const closeTaskSockets = useCallback(() => {
    Array.from(taskSocketsRef.current).forEach(socket => {
      socket.close();
    });
    taskSocketsRef.current.clear();
  }, []);

  const runTask = useCallback(
    (url: string) => {
      const socket = new WebSocketClient(url);
      taskSocketsRef.current.add(socket);
      socket.onClose = () => {
        taskSocketsRef.current.delete(socket);
      };
      socket.onMessage = async (message: any) => {
        if (!canParseJson(message.data)) return;
        const data = JSON.parse(message.data);

        const state = useTaskStore.getState();
        const stateTaskList = state.tasksList;
        const index = stateTaskList.findIndex(
          (task: any) => task.id === data.progress_info?.task_id
        );
        if (index !== -1) {
          stateTaskList[index].progress_info = data.progress_info;
          state.setTasksList(stateTaskList);
        }

        if (data && ['load_start', 'load_end', 'prompt_id'].includes(data.type)) {
          const taskState = useTaskStore.getState();
          const listCopy = [...taskState.tasksList];
          const taskId = data.task_id || data.progress_info?.task_id;
          const targetIndex = taskId
            ? listCopy.findIndex((task: any) => task.id === taskId)
            : listCopy.findIndex((task: any) => task.status === 'Preparing');

          if (targetIndex !== -1) {
            listCopy[targetIndex] = {
              ...listCopy[targetIndex],
              preparingData: data,
            };
            taskState.setTasksList(listCopy);
          }
        }

        if (data.type === 'error' || data.type === 'execution_error') {
          if (isBalanceInsufficientPayload(data.data || {})) {
            const msg = 'BZ 币余额不足，请充值后重试。';
            setErrorMessage(msg);
            setPreviewResult({ type: 'error', message: msg });
            openBalancePrompt(msg);
            return;
          }

          const msg = data.data?.error_message || data.data?.exception_message || '任务执行失败';
          setErrorMessage(msg);
          setPreviewResult({ type: 'error', message: msg });
        }
      };
    },
    [openBalancePrompt]
  );

  const getDetail = useCallback(async () => {
    try {
      const taskId = searchParams?.get('taskId');
      const sourceCreationId = searchParams?.get('creation_id');
      const source = searchParams?.get('source');

      let url = `/x/v1/webapp/${id}`;
      const params = new URLSearchParams();

      if (source) params.append('source', source);
      if (taskId) params.append('task_id', taskId);
      if (sourceCreationId) params.append('creation_id', sourceCreationId);

      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }

      const res = await clientFetch(url);
      if (!res || res.code !== 20000) {
        const apiErrorMsg = res?.message || '应用不存在或暂无访问权限';
        setPageErrorMessage(apiErrorMsg);
        setDetailData(null);
        setInputValues([]);
        setLoading(false);
        showErrorToast(apiErrorMsg);
        return;
      }

      setDetailData(res.data);
      setInputValues(normalizeInputNodes(res.data.input_nodes));
    } catch (err: any) {
      setPageErrorMessage(err?.message || '应用详情加载失败');
    } finally {
      setLoading(false);
    }
  }, [id, searchParams]);

  useEffect(() => {
    sessionStorage.setItem('LCLink', uuid25());
    fetchDictData();
    loadFromStorage('WEBAPP');

    if (initialDetailData || initialError) {
      setLoading(false);
    } else {
      getDetail();
    }

    if (initialError?.message) {
      setPageErrorMessage(initialError.message);
      setTimeout(() => showErrorToast(initialError.message!), 0);
    }

    isLoginPermit(async () => {
      await initializeQueue('WEBAPP');
      await useTaskStore.getState().getData(1, false, [...WEBAPP_TASK_TYPE]);
      const state = useTaskStore.getState();
      const tasksWithWsUrl = state.tasksList.filter((item: TaskItem) => item.ws_url || item.wsUrl);
      for (const task of tasksWithWsUrl) {
        const wsUrl = task.ws_url || task.wsUrl;
        runTask(`${wsUrl}&token=${Cookies.get('auth_token')}&lang=zh`);
      }
    }, false);

    clientFetch('/x/v1/user/metadata')
      .then(metadataResponse => {
        const userId = metadataResponse?.data?.id;
        if (!userId) return;
        const socket = new WebSocketClient(
          `/comfy/draft/ws?userId=${userId}&type=WEBAPP&lang=zh&token=${Cookies.get('auth_token')}&client_id=${sessionStorage.getItem('LCLink')}`
        );
        socketRef.current = socket;
        socket.onMessage = async (message: any) => {
          if (!canParseJson(message.data)) return;
          const data = JSON.parse(message.data);
          const currentClientId = sessionStorage.getItem('LCLink');
          const isClientIdMatch = data.clientId === currentClientId;
          const state = useTaskStore.getState();

          const checkTaskExists = (taskId: string | number) =>
            state.tasksList.some((task: any) => task.id === taskId);

          if (data.type === 'progress_state' && data.progress_info) {
            const taskId = data.progress_info.task_id;
            if (checkTaskExists(taskId)) {
              const stateTaskList = state.tasksList;
              const index = stateTaskList.findIndex((task: any) => task.id === taskId);
              if (index !== -1) {
                stateTaskList[index].progress_info = data.progress_info;
                state.setTasksList(stateTaskList);
              }
            }
          }

          if (!data.status) return;

          const taskId = data.taskId;
          if (taskId) {
            await useTaskStore.getState().updateTaskById(taskId, [...WEBAPP_TASK_TYPE]);
            updateTaskStatus(taskId, data.status as any);
          }

          if (data.status === 'Preparing') {
            if (currentTaskIdRef.current !== data.taskId) return;
            setErrorMessage('');
            setPreviewResult('loading');
            runTask(
              `${data.wsUrl}&token=${Cookies.get('auth_token')}&lang=zh&client_id=${sessionStorage.getItem('LCLink')}`
            );
          }

          if (data.status === 'Failed') {
            const myTaskId = currentTaskIdRef.current;
            if (!myTaskId || myTaskId !== data.taskId) return;
            const taskDetail = getTaskDetailFromStore(myTaskId);
            const msg = taskDetail?.outputs?.[0]?.error_msg || data.message || '运行失败';
            setErrorMessage(msg);
            setPreviewResult({ type: 'error', message: msg });
            if (isBalanceInsufficientErrorText(msg)) {
              openBalancePrompt(msg);
            }
            currentTaskIdRef.current = null;
          }

          if (data.status === 'Success') {
            if (!isClientIdMatch) return;
            const myTaskId = currentTaskIdRef.current;
            if (!myTaskId || myTaskId !== data.taskId) return;
            const taskDetail = getTaskDetailFromStore(myTaskId);
            if (taskDetail?.outputs?.length) {
              setPreviewResult(taskDetail.outputs);
            } else {
              setPreviewResult({
                type: 'error',
                message: '本次运行未产生可预览结果，请调整参数后重试。',
              });
            }
            currentTaskIdRef.current = null;
          }
        };
      })
      .catch(() => {});

    return () => {
      socketRef.current?.close();
      socketRef.current = null;
      closeTaskSockets();
    };
  }, [
    closeTaskSockets,
    fetchDictData,
    getDetail,
    id,
    initialDetailData,
    initialError,
    initializeQueue,
    loadFromStorage,
    openBalancePrompt,
    runTask,
  ]);

  useEffect(() => {
    if (!tasksOpen) return;
    getData(1, false, [...WEBAPP_TASK_TYPE]);
  }, [tasksOpen, getData, selectedStatuses]);

  const loadQueueData = useCallback(async () => {
    if (activeQueueData || queueLoading) return;
    setQueueLoading(true);
    try {
      await fetchQueueData('WEBAPP');
    } finally {
      setQueueLoading(false);
    }
  }, [activeQueueData, fetchQueueData, queueLoading]);

  useEffect(() => {
    if (paramsOpen) {
      loadQueueData();
    }
  }, [loadQueueData, paramsOpen]);

  const handleFork = async () => {
    if (!detailData) return;

    const method = isForked ? 'DELETE' : 'POST';
    const result = await clientFetch(`/x/v1/bizy_models/versions/${detailData.id}/fork`, {
      method,
      body: { model_version_id: detailData.id },
    });

    if (result?.code === 20000) {
      setDetailData(prev => {
        if (!prev) return null;
        const current = prev.counter?.forked_count || 0;
        return {
          ...prev,
          forked: !isForked,
          counter: {
            ...prev.counter,
            forked_count: isForked ? Math.max(0, current - 1) : current + 1,
          },
        };
      });
    }
  };

  const handleLike = async () => {
    if (!detailData) return;
    const res = await clientFetch(`/x/v1/bizy_models/versions/${detailData.id}/like`, {
      method: 'POST',
      body: { model_version_id: detailData.id },
    });
    if (!res || res.code !== 20000) return;

    setDetailData(prev => {
      if (!prev) return null;
      const current = prev.counter?.liked_count || 0;
      return {
        ...prev,
        liked: !prev.liked,
        counter: {
          ...prev.counter,
          liked_count: prev.liked ? Math.max(0, current - 1) : current + 1,
        },
      };
    });
  };

  const handleRun = useCallback(async () => {
    isLoginPermit(async () => {
      const valuesArray = Array.isArray(inputValues) ? inputValues : [];
      const invalidFields = valuesArray.filter(item => {
        if (!item.__hasDefaultFieldValue) return false;

        const fieldValue = item.field_value;
        const fieldType = item.field_type?.toLowerCase();
        const isEmpty =
          fieldValue === null ||
          fieldValue === undefined ||
          fieldValue === '' ||
          (typeof fieldValue === 'string' && fieldValue.trim() === '');

        if (fieldType === 'toggle' || fieldType === 'boolean') {
          return fieldValue === null || fieldValue === undefined;
        }

        if (fieldType === 'hidden') {
          if (fieldValue === null || fieldValue === undefined) return true;
          if (typeof fieldValue !== 'string') return false;
          if (fieldValue.startsWith('blob:')) return true;
          return fieldValue.trim() === '';
        }

        return isEmpty;
      });

      if (invalidFields.length > 0) {
        setParamsOpen(true);
        showErrorToast(`请先完善 ${invalidFields.length} 个必填参数`);
        return;
      }

      setPreviewResult('loading');
      setErrorMessage('');
      setParamsOpen(false);

      const input_values: Record<string, any> = {};
      valuesArray.forEach((item: any) => {
        let finalValue = item.field_value;

        if (item.field_type?.toLowerCase() === 'combo') {
          let parsedOptions = item.field_options;
          if (typeof parsedOptions === 'string') {
            try {
              parsedOptions = JSON.parse(parsedOptions);
            } catch {}
          }
          if (parsedOptions?.values && Array.isArray(parsedOptions.values)) {
            const matchedOption = parsedOptions.values.find(
              (opt: any) => String(opt) === String(finalValue)
            );
            if (matchedOption !== undefined) {
              finalValue = matchedOption;
            }
          }
        }

        if (item.is_load_field === true) {
          if (typeof finalValue === 'object' && finalValue?.modelVersionId) {
            const parsedOptions = parseModelOptions(item.field_options);
            const modelVersionId =
              typeof finalValue.modelVersionId === 'number'
                ? finalValue.modelVersionId
                : Number(finalValue.modelVersionId);
            const displayName = parsedOptions
              ? findDisplayNameByVersionId(parsedOptions, modelVersionId)
              : undefined;
            input_values[item.variable_name] =
              displayName !== undefined ? displayName : finalValue.modelVersionId;
          } else {
            input_values[item.variable_name] = finalValue;
          }
        } else {
          input_values[item.variable_name] = finalValue;
        }
      });

      const res = (await clientFetch('/w/v1/webapp/task/create', {
        method: 'POST',
        body: {
          web_app_id: detailData?.id,
          backend_id: await getValidBackendId('WEBAPP', { silent: true }),
          client_id: sessionStorage.getItem('LCLink'),
          suppress_preview_output: localStorage.getItem('suppress_preview_output') === 'true',
          input_values,
        },
        skipErrorCodeHandler: true,
        skipShowErrorToast: true,
        skipServiceDownToast: true,
      }).catch(err => {
        const msg = err?.message || '任务创建失败，请稍后重试';
        const errorCode = Number(err?.code);

        setErrorMessage(msg);
        currentTaskIdRef.current = null;

        if (errorCode === 20049 || isBalanceInsufficientErrorText(msg)) {
          setPreviewResult('');
          openBalancePrompt(msg);
          return null;
        }

        if (errorCode === 30039) {
          setPreviewResult('');
          openQueueLimitPrompt(msg);
          return null;
        }

        setPreviewResult({ type: 'error', message: msg });
        return null;
      })) as CreateTaskResponse | null;

      if (!res || res.code !== 20000) {
        const msg = res?.message || '任务创建失败，请稍后重试';
        const errorCode = Number(res?.code);

        setErrorMessage(msg);
        currentTaskIdRef.current = null;

        if (errorCode === 20049 || isBalanceInsufficientErrorText(msg)) {
          setPreviewResult('');
          openBalancePrompt(msg);
          return;
        }

        if (errorCode === 30039) {
          setPreviewResult('');
          openQueueLimitPrompt(msg);
          return;
        }

        if (errorCode === 401) {
          setPreviewResult('');
          showErrorToast(msg || '请先登录');
          return;
        }

        setPreviewResult({ type: 'error', message: msg });
        return;
      }

      if (res.data?.task_id) {
        currentTaskIdRef.current = res.data.task_id;
        setTasksOpen(true);
      }
    });
  }, [detailData?.id, getValidBackendId, inputValues, openBalancePrompt, openQueueLimitPrompt]);

  const previewItems = useMemo(() => {
    if (Array.isArray(previewResult)) {
      return previewResult
        .filter((item: any) => item.object_url && isPreviewableMedia(item.object_url))
        .map((item: any) => item.object_url);
    }
    return [];
  }, [previewResult]);

  const coverItems = detailData?.cover_urls || [];
  const galleryItems = previewItems.length > 0 ? previewItems : coverItems;
  const hasResult = previewItems.length > 0;

  const statusOptions = [
    { value: 'Running', label: '生成中' },
    { value: 'Queuing', label: '排队中' },
    { value: 'Preparing', label: '准备中' },
    { value: 'Failed', label: '失败' },
    { value: 'Success', label: '完成' },
  ];

  const currentQueueLabel = (() => {
    if (selection.queueType === 'share') return shareList[0]?.name || '共享队列';
    if (selection.queueType === 'on_demand' && selection.autoMode) return '专属 Auto';
    const selected = onDemandList.find((item: any) => item.id === selection.queueId);
    return selected?.name || '专属队列';
  })();

  if (loading) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center bg-[#06101d] text-white">
        <Loader2 className="mb-3 h-7 w-7 animate-spin text-purple-400" />
        <span className="text-sm text-slate-400">正在加载应用...</span>
      </div>
    );
  }

  if (!detailData) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center bg-[#06101d] px-6 text-white">
        <CircleAlert className="mb-4 h-10 w-10 text-red-400" />
        <p className="text-center text-base text-slate-200">
          {pageErrorMessage || getAppDetailErrorMessage(initialError)}
        </p>
        <Button
          variant="outline"
          className="mt-5 border-white/20 bg-white/5 text-white"
          onClick={() => {
            if (sourceCreationId) {
              router.push(`/creation?creationId=${sourceCreationId}`);
              return;
            }
            router.push('/community/app');
          }}
        >
          {sourceCreationId ? '返回作品' : '返回应用列表'}
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#06101d] text-white">
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 pb-3 pt-[calc(14px+env(safe-area-inset-top))]">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/35 backdrop-blur"
          onClick={() => router.back()}
          aria-label="返回"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          className="flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-black/35 px-3 text-xs text-slate-200 backdrop-blur"
          onClick={() => setTasksOpen(true)}
        >
          <ListChecks className="h-4 w-4" />
          任务
        </button>
      </div>

      <main className="pb-[calc(108px+env(safe-area-inset-bottom))]">
        <section className="relative h-[72dvh] min-h-[480px] max-h-[680px] overflow-hidden bg-slate-950">
          {galleryItems.length > 0 ? (
            <div className="flex h-full snap-x snap-mandatory overflow-x-auto scroll-smooth">
              {galleryItems.map((mediaUrl, index) => (
                <div
                  key={`${mediaUrl}-${index}`}
                  className="relative flex h-full w-full shrink-0 snap-start items-center justify-center"
                >
                  <MediaFrame
                    src={hasResult ? mediaUrl : processImageUrl(mediaUrl)}
                    alt={detailData.name}
                    activeResult={hasResult}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              暂无预览
            </div>
          )}

          {previewResult && !Array.isArray(previewResult) && previewResult !== 'loading' && (
            <div className="absolute inset-x-4 bottom-24 rounded-xl border border-red-500/30 bg-red-950/70 p-4 text-sm text-red-100 backdrop-blur">
              <div className="mb-2 flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4" />
                运行失败
              </div>
              <div className="max-h-28 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed">
                {previewResult.message || errorMessage || '任务执行失败'}
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#06101d] via-[#06101d]/70 to-transparent" />
          <div className="absolute inset-x-4 bottom-5">
            <div className="mb-3 flex flex-wrap gap-2">
              {detailData.tags?.slice(0, 3).map(tag => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] text-slate-100 backdrop-blur"
                >
                  {tagname(tag)}
                </span>
              ))}
            </div>
            <h1 className="text-[22px] font-semibold leading-tight text-white">
              {detailData.name}
            </h1>
            <div className="mt-3 flex items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Play className="h-3.5 w-3.5" />
                {formatCoinAmount(detailData.counter?.used_count || 0)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5" />
                {formatCoinAmount(detailData.counter?.forked_count || 0)}
              </span>
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="h-3.5 w-3.5" />
                {formatCoinAmount(detailData.counter?.liked_count || 0)}
              </span>
              {detailData.base_model && (
                <span className="min-w-0 truncate text-slate-400">{detailData.base_model}</span>
              )}
            </div>
          </div>
        </section>

        <section className="px-4 py-5">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={
                  (isFromMyFork ? detailData.original_user_avatar : detailData.user_avatar) ||
                  'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'
                }
                alt=""
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">
                  {(isFromMyFork ? detailData.original_user_name : detailData.user_name) || '用户'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  发布于 {detailData.created_at || '-'}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => isLoginPermit(handleFork)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                  isForked
                    ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
                aria-label="收藏"
              >
                <Star className={`h-4 w-4 ${isForked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => isLoginPermit(handleLike)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                  isLiked
                    ? 'border-purple-400/40 bg-purple-500/20 text-purple-200'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
                aria-label="点赞"
              >
                <ThumbsUp className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {detailData.intro && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <button
                type="button"
                className="flex w-full items-center justify-between"
                onClick={() => setGuideOpen(value => !value)}
              >
                <span className="text-sm font-semibold">使用指南</span>
                <span className="text-xs text-slate-400">{guideOpen ? '收起' : '展开'}</span>
              </button>
              <div
                className={`mt-3 overflow-hidden text-xs leading-relaxed text-slate-300 ${
                  guideOpen ? '' : 'line-clamp-4'
                }`}
              >
                {children && detailData.intro === initialDetailData?.intro ? (
                  children
                ) : (
                  <MarkdownEditor
                    previewMode
                    value={detailData.intro}
                    onChange={() => {}}
                    className="w-full bg-transparent"
                  />
                )}
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setParamsOpen(true)}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] text-sm text-slate-100"
            >
              <Settings2 className="h-4 w-4" />
              参数设置
            </button>
            {detailData.workflow_id && (
              <button
                type="button"
                onClick={() =>
                  toComfyui(`/pc/comfy-ui?load=local&id=${detailData.draft_id}`, {
                    method: 'push',
                    router,
                  })
                }
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] text-sm text-slate-100"
              >
                <Workflow className="h-4 w-4" />
                工作流
              </button>
            )}
          </div>
        </section>
      </main>

      {!shouldHideFloatingRunBar && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#07111f]/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <button
              type="button"
              className="inline-flex items-center gap-1"
              onClick={() => setParamsOpen(true)}
            >
              <Settings2 className="h-3.5 w-3.5" />
              {currentQueueLabel}
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1"
              onClick={() => setTasksOpen(true)}
            >
              <Clock3 className="h-3.5 w-3.5" />
              查看任务
            </button>
          </div>
          {isAnyUploading ? (
            <div className="flex h-12 items-center justify-center rounded-xl bg-slate-700 text-sm text-slate-300">
              上传中...
            </div>
          ) : (
            <button
              type="button"
              onClick={handleRun}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6E29F6] text-sm font-semibold text-white shadow-[0_10px_30px_rgba(110,41,246,0.28)] active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              运行应用
            </button>
          )}
        </div>
      )}

      <Sheet open={paramsOpen} title="运行前设置" onClose={() => setParamsOpen(false)}>
        <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">运行队列</div>
              <div className="mt-1 text-xs text-slate-500">{currentQueueLabel}</div>
            </div>
            {queueLoading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => selectShareQueue('WEBAPP')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                selection.queueType === 'share'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-900 text-slate-300'
              }`}
            >
              <span>{shareList[0]?.name || '共享队列'}</span>
              {selection.queueType === 'share' && <Check className="h-4 w-4" />}
            </button>

            {onDemandList.length > 0 && (
              <button
                type="button"
                onClick={() => toggleAutoMode('WEBAPP', true)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                  selection.queueType === 'on_demand' && selection.autoMode
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-900 text-slate-300'
                }`}
              >
                <span>专属 Auto</span>
                {selection.queueType === 'on_demand' && selection.autoMode && (
                  <Check className="h-4 w-4" />
                )}
              </button>
            )}

            {onDemandList.map((item: any) => (
              <button
                key={String(item.id)}
                type="button"
                onClick={() => selectOnDemandQueue('WEBAPP', item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                  selection.queueType === 'on_demand' &&
                  !selection.autoMode &&
                  selection.queueId === item.id
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-900 text-slate-300'
                }`}
              >
                <span className="min-w-0 truncate">{item.name}</span>
                {selection.queueType === 'on_demand' &&
                  !selection.autoMode &&
                  selection.queueId === item.id && <Check className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          {inputValues.length > 0 ? (
            inputValues.map((item: any, index: number) => (
              <div key={`${item.node_id}-${item.field_name}-${index}`}>
                <div className="mb-2 flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-100">{item.field_label}</p>
                  {item.__hasDefaultFieldValue && (
                    <span className="rounded-full bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-200">
                      必填
                    </span>
                  )}
                </div>
                {item.field_tooltip && (
                  <div className="mb-2 flex items-start gap-1 rounded-lg bg-slate-900 px-2 py-2 text-xs leading-relaxed text-slate-400">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{item.field_tooltip}</span>
                  </div>
                )}
                <WidgetRenderer
                  widget={{
                    node_id: item.node_id,
                    node_name: item.node_name,
                    node_type: item.node_type,
                    name: item.field_name,
                    type: item.field_type,
                    options: item.field_options,
                    label: item.field_label,
                    value: item.field_value,
                    variable_name: item.variable_name,
                    is_load_field: item.is_load_field,
                  }}
                  onChange={value => {
                    setInputValues(prev => {
                      const next = [...prev];
                      next[index] = {
                        ...next[index],
                        field_value: value,
                      };
                      setIsAnyUploading(
                        next.some(v => {
                          const fieldValue = getUploadStatusValue(v?.field_value);
                          return typeof fieldValue === 'string' && fieldValue.startsWith('blob:');
                        })
                      );
                      return next;
                    });
                  }}
                  disabled={false}
                  className="w-full"
                  mobileMode={true}
                />
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-400">
              这个应用没有需要填写的参数。
            </div>
          )}
        </div>

        <div className="sticky bottom-0 z-20 mt-6 bg-[#07111f] pt-3">
          <button
            type="button"
            onClick={handleRun}
            disabled={isAnyUploading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6E29F6] text-sm font-semibold text-white disabled:opacity-60"
          >
            <Play className="h-4 w-4 fill-current" />
            保存并运行
          </button>
        </div>
      </Sheet>

      <Sheet open={tasksOpen} title="任务" onClose={() => setTasksOpen(false)}>
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {statusOptions.map(option => (
            <button
              key={option.value}
              type="button"
              onClick={() => toggleStatus(option.value)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${
                selectedStatuses.includes(option.value)
                  ? 'bg-purple-600 text-white'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {tasksList.length === 0 && !tasksLoading && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-6 text-center text-sm text-slate-400">
              暂无任务
            </div>
          )}

          {tasksList.map((task, index) => {
            const actionMeta = getTaskActionMeta(task.status);

            return (
              <div key={`${task.id}-${task.created_at}`} className="rounded-xl bg-slate-900 p-3">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="min-w-0 flex-1 truncate text-sm font-medium text-slate-100">
                        {task.draft_name || detailData.name}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[11px] ${getTaskStatusBadgeClass(task.status)}`}
                      >
                        {formatStatus(task.status)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">ID {task.id}</div>
                  </div>
                </div>

                {task.status === 'Running' && task.progress_info && (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-purple-500"
                      style={{
                        width: `${
                          task.progress_info.total > 0
                            ? (task.progress_info.progress / task.progress_info.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                )}

                {task.outputs?.[0]?.error_msg && (
                  <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-red-300">
                    {task.outputs[0].error_msg}
                  </p>
                )}

                <TaskOutputPreview task={task} onPreview={openTaskPreview} />

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 text-[11px] text-slate-500">{task.created_at}</div>
                  <button
                    type="button"
                    onClick={() => openTaskActionPrompt(task, index)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 text-xs font-medium text-red-200 active:scale-[0.98]"
                  >
                    {actionMeta.type === 'interrupt' ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : actionMeta.type === 'cancel' ? (
                      <X className="h-3.5 w-3.5" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    {actionMeta.label}
                  </button>
                </div>
              </div>
            );
          })}

          {tasksLoading && (
            <div className="flex justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            </div>
          )}

          {tasksList.length > 0 && (
            <button
              type="button"
              onClick={() => loadMoreTasks([...WEBAPP_TASK_TYPE])}
              className="h-10 w-full rounded-xl bg-white/5 text-sm text-slate-300"
            >
              加载更多
            </button>
          )}
        </div>
      </Sheet>

      <Sheet
        open={Boolean(actionPrompt)}
        title={actionPrompt?.title || ''}
        onClose={closeActionPrompt}
      >
        <div className="space-y-5 pb-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            {actionPrompt?.message}
          </div>

          <div className="grid grid-cols-1 gap-3">
            {actionPrompt?.showCancel !== false && (
              <button
                type="button"
                onClick={closeActionPrompt}
                className="flex h-11 w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-sm text-slate-200"
              >
                {actionPrompt?.cancelText || '取消'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const onConfirm = actionPrompt?.onConfirm;
                closeActionPrompt();
                onConfirm?.();
              }}
              className={`flex h-12 w-full items-center justify-center rounded-xl text-sm font-semibold text-white ${
                actionPrompt?.confirmTone === 'danger' ? 'bg-red-600' : 'bg-[#6E29F6]'
              }`}
            >
              {actionPrompt?.confirmText || '知道了'}
            </button>
          </div>
        </div>
      </Sheet>

      {creationDetailId && (
        <div className="fixed inset-0 z-[160] bg-[#020617]">
          <WapCreationDetail id={Number(creationDetailId)} />
        </div>
      )}

      {taskPreview && (
        <div className="fixed inset-0 z-[190] bg-black">
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pb-3 pt-[calc(14px+env(safe-area-inset-top))]">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
              onClick={closeTaskPreview}
              aria-label="关闭预览"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="rounded-full bg-black/45 px-3 py-1 text-xs text-slate-200 backdrop-blur">
              {taskPreview.index + 1} / {taskPreview.items.length}
            </div>
          </div>

          <div
            ref={previewSurfaceRef}
            className="relative flex h-full items-center justify-center overflow-hidden px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-[calc(72px+env(safe-area-inset-top))]"
            style={{
              touchAction: isCurrentPreviewVideo ? 'auto' : 'none',
              overscrollBehaviorX: 'contain',
            }}
          >
            <AnimatePresence custom={taskPreviewDirection} initial={false} mode="wait">
              <motion.div
                key={`${taskPreview.items[taskPreview.index]}-${taskPreview.index}`}
                custom={taskPreviewDirection}
                variants={previewMotionVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  duration: 0.26,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute inset-0 flex items-center justify-center px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-[calc(72px+env(safe-area-inset-top))]"
              >
                <MediaFrame
                  src={taskPreview.items[taskPreview.index]}
                  alt={taskPreview.title || '任务结果预览'}
                  activeResult
                />
              </motion.div>
            </AnimatePresence>

            {taskPreview.items.length > 1 && taskPreview.index > 0 && (
              <button
                type="button"
                className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
                onClick={() => moveTaskPreview('prev')}
                aria-label="上一张"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {taskPreview.items.length > 1 && taskPreview.index < taskPreview.items.length - 1 && (
              <button
                type="button"
                className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
                onClick={() => moveTaskPreview('next')}
                aria-label="下一张"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="absolute bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 z-20">
            <button
              type="button"
              className="flex h-12 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-slate-950 shadow-[0_12px_30px_rgba(0,0,0,0.35)] disabled:opacity-60"
              onClick={handleDownloadPreview}
              disabled={previewDownloading}
            >
              {previewDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              下载
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
