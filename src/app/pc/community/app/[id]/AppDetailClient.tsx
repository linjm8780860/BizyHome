'use client';
import Image from 'next/image';
import { canParseJson, formatCoinAmount } from '@/lib/utils';
import TaskSidebar, { TaskSidebarRef } from '@/components/pc/models/TaskSidebar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  Play,
  Star,
  ThumbsUp,
  Workflow,
  Edit,
  ChevronsRight,
  Trash2,
  Info,
  CircleAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getProcessedImageUrl, isLoginPermit, isGifImage, uuid25, toComfyui } from '@/utils/utils';
import { isImageFile, isVideoFile } from '@/utils/fileTypes';
import McpIcon from '@/assets/images/MCP.svg';
import { parseModelOptions, findDisplayNameByVersionId } from '@/utils/modelOptions';

import CodeDisplay from '@/components/pc/models/CodeDisplay';
import VTooltip from '@/components/pc/models/vTooltip';
import { clientFetch } from '@/utils/clientFetch';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { WebSocketClient } from '@/utils/socket';
import { useTaskStore, TaskItem } from '@/store/taskStore';
import { useQueueStore } from '@/store/queueStore';
import RunWithQueueButton from '@/components/pc/models/RunWithQueueButton';
import { updateTaskStatus } from '@/utils/task';

import Cookies from 'js-cookie';
import WidgetRenderer from '@/components/common/widgets/WidgetRenderer';
import UserInfoCard from '@/components/common/UserInfoCard';

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/common/carousel';
import { useUserStore } from '@/store/userStore';
import MarkdownEditor from '@/components/common/markdown/Index';
import { vConfirm } from '@/components/vConfirm';
import { isBalanceInsufficientPayload } from '@/utils/balanceInsufficient';
import { WebAppDetailData } from '@/types/webapp';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import SmartImage from '@/components/common/SmartImage';
import ReturnImagesSection from '@/components/community/ReturnImagesSection';
import ScrollToReturnImages from '@/components/community/ScrollToReturnImages';
import CreationDetail from '@/components/creations/CreationDetail';
import MediaSwiper from '@/components/community/MediaSwiper';
import { normalizeInputNodes } from '@/utils/webapp';
import { showErrorToast } from '@/components/pc/models/toast-utils';

// 任务创建接口返回结构TS定义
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

interface AppDetailClientProps {
  id: string;
  initialDetailData: WebAppDetailData | null;
  initialInputValues?: any[];
  initialError?: AppDetailError;
  children?: React.ReactNode;
}

function getAppDetailErrorMessage(error?: AppDetailError) {
  if (!error) return '应用不存在';
  if (error.status === 0) return '应用详情加载失败，请稍后重试';
  if (error.status === 401 || error.status === 403) return '应用不存在或暂无访问权限';
  if (error.status === 404) return '应用不存在';
  return '应用不存在或暂无访问权限';
}

// 处理图片URL，添加OSS处理参数
const processImageUrl = (url: string): string => {
  if (!url) return url;
  const normalizedUrl = getProcessedImageUrl(url, 'common');
  const ossProcessParam = isGifImage(normalizedUrl)
    ? 'x-oss-process=image/resize,w_764,m_lfit'
    : 'x-oss-process=image/resize,w_764,m_lfit/format,webp';

  if (normalizedUrl.includes(ossProcessParam)) {
    return normalizedUrl;
  }
  if (normalizedUrl.includes('x-oss-process=')) {
    return normalizedUrl;
  }

  const separator = normalizedUrl.includes('?') ? '&' : '?';
  return `${normalizedUrl}${separator}${ossProcessParam}`;
};

// 预览媒体组件，提取到组件外部避免重复创建
const PreviewMedia = ({ mediaUrl, alt = 'Preview' }: { mediaUrl: string; alt?: string }) => {
  const [videoLoaded, setVideoLoaded] = useState(false);
  const isVideo = useMemo(() => /\.(mp4|webm|ogg|mov|avi|mkv)(\?.*)?$/i.test(mediaUrl), [mediaUrl]);

  // 当 mediaUrl 变化时，重置 videoLoaded 状态
  useEffect(() => {
    if (isVideo) {
      setVideoLoaded(false);
    }
  }, [mediaUrl, isVideo]);

  if (isVideo) {
    return (
      <div className="w-full h-[calc(100vh-300px)] flex items-center justify-center relative">
        {!videoLoaded && (
          <div
            className="absolute inset-0 m-auto animate-pulse bg-slate-800 rounded-lg"
            style={{ width: '800px', height: '600px' }}
          />
        )}
        <video
          key={mediaUrl}
          src={mediaUrl}
          className="rounded-lg mx-auto max-h-full max-w-full"
          controls
          preload="metadata"
          poster=""
          onLoadedData={() => setVideoLoaded(true)}
          style={{ opacity: videoLoaded ? 1 : 0, transition: 'opacity 0.3s' }}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100vh-300px)] relative flex items-center justify-center">
      <SmartImage
        key={mediaUrl}
        src={processImageUrl(mediaUrl)}
        alt={alt}
        contain={true}
        className="rounded-lg h-full w-full"
        unoptimized
      />
    </div>
  );
};

const MemoizedPreviewMedia = React.memo(PreviewMedia);

export default function AppDetailClient({
  id,
  initialDetailData,
  initialInputValues = [],
  initialError,
  children,
}: AppDetailClientProps) {
  const { toast } = useToast();
  const [showRightSidebar, setShowRightSidebar] = useState(false);
  const searchParams = useSearchParams();
  const isFromMy = searchParams?.get('source') === 'my';
  const [isForked, setIsForked] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [detailData, setDetailData] = useState<WebAppDetailData | null>(initialDetailData);
  const [inputValues, setInputValues] = useState<any[]>(initialInputValues);
  const taskSidebarRef = useRef<TaskSidebarRef>(null);
  const [loading, setLoading] = useState(!initialDetailData && !initialError);
  const [bigMarkdownHeight, setBigMarkdownHeight] = useState(false);
  const [previewResult, setPreviewResult] = useState<any>('');
  const [isAnyUploading, setIsAnyUploading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const [showExpandButton, setShowExpandButton] = useState(false);
  const { fetchDictData, dictData } = useUserStore();
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const router = useRouter();
  const currentTaskIdRef = useRef<number | null>(null); // 保存当前运行的任务ID
  const creationDetailId = searchParams?.get('creationId');
  const [pageErrorMessage, setPageErrorMessage] = useState(initialError?.message || '');

  useEffect(() => {
    if (!initialDetailData && !initialError) return;

    setDetailData(initialDetailData);
    setInputValues(initialInputValues);
    if (initialError?.message) {
      setPageErrorMessage(initialError.message);
      setTimeout(() => {
        showErrorToast(initialError.message!);
      }, 0);
    }
    setLoading(false);
  }, [initialDetailData, initialInputValues, initialError]);

  // 从 taskStore 的 tasksList 中获取任务详情
  const getTaskDetailFromStore = (taskId: string | number) => {
    const state = useTaskStore.getState();
    const task = state.tasksList.find((item: TaskItem) => item.id === Number(taskId));
    return task || null;
  };

  const isFromMyFork = (detailData?.parent_id ?? 0) > 0;

  useEffect(() => {
    if (isFromMyFork) {
      setIsForked(detailData?.forked !== false);
    } else {
      setIsForked(detailData?.forked === true);
    }
  }, [detailData, isFromMyFork]);

  useEffect(() => {
    setIsLiked(detailData?.liked === true);
  }, [detailData]);

  // 检测内容是否溢出
  useEffect(() => {
    if (!contentRef.current || !detailData?.intro) return;

    const checkOverflow = () => {
      if (contentRef.current) {
        // 兼容客户端 MarkdownEditor 和服务端 Markdown 渲染节点。
        const markdownContent = contentRef.current.querySelector(
          '.wmde-markdown, [data-server-markdown="true"]'
        );
        const containerHeight = contentRef.current.clientHeight;
        let contentHeight = 0;
        if (markdownContent) {
          const element = markdownContent as HTMLElement;
          const computedStyle = window.getComputedStyle(element);
          const paddingBottom = parseFloat(computedStyle.paddingBottom) || 0;
          contentHeight = element.scrollHeight - paddingBottom;
        } else {
          contentHeight = contentRef.current.scrollHeight;
        }
        const tolerance = 3;
        const isOverflowing = contentHeight > containerHeight + tolerance;
        if (bigMarkdownHeight) {
          setShowExpandButton(true);
        } else {
          setShowExpandButton(isOverflowing);
        }
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      setTimeout(checkOverflow, 100);
    });

    resizeObserver.observe(contentRef.current);
    const timer = setTimeout(checkOverflow, 300);

    return () => {
      resizeObserver.disconnect();
      clearTimeout(timer);
    };
  }, [detailData?.intro, bigMarkdownHeight]);

  const { getValidBackendId } = useQueueStore();

  const handleRun = async () => {
    isLoginPermit(async () => {
      const valuesArray = Array.isArray(inputValues) ? inputValues : [];

      // 只校验接口返回时带默认值的字段；没有默认值的字段允许为空
      const invalidFields = valuesArray.filter(item => {
        if (!item.__hasDefaultFieldValue) {
          return false;
        }

        const fieldValue = item.field_value;
        const fieldType = item.field_type?.toLowerCase();

        // 辅助函数：判断是否为空值
        const isEmpty = () => {
          return (
            fieldValue === null ||
            fieldValue === undefined ||
            fieldValue === '' ||
            (typeof fieldValue === 'string' && fieldValue.trim() === '')
          );
        };

        // 1. 开关类型：只排除 null/undefined（false 是有效值）
        if (fieldType === 'toggle' || fieldType === 'boolean') {
          return fieldValue === null || fieldValue === undefined;
        }

        // 2. 媒体文件类型：必须是完整的 HTTPS URL（不能是 blob:）
        if (fieldType === 'hidden') {
          return (
            !fieldValue ||
            typeof fieldValue !== 'string' ||
            fieldValue.startsWith('blob:') ||
            fieldValue.trim() === '' ||
            !fieldValue.startsWith('https://')
          );
        }

        // 3. 其他所有类型（number/slider/text/string/customtext/combo/default）
        return isEmpty();
      });

      // 如果有任何字段无效，阻止提交
      if (invalidFields.length > 0) {
        toast({
          variant: 'default',
          title: '提示',
          description: `请填写所有字段，当前有 ${invalidFields.length} 个字段未填写或无效`,
          className: 'bg-yellow-500/60 text-white border-yellow-600',
          duration: 3000,
        });
        return;
      }

      // 设置 loading
      setPreviewResult('loading');
      setErrorMessage('');

      const input_values: { [key: string]: any } = {};
      valuesArray.forEach((item: any) => {
        let finalValue = item.field_value;

        // combo 类型：根据 options 恢复值的原始类型
        if (item.field_type?.toLowerCase() === 'combo') {
          let parsedOptions = item.field_options;
          if (typeof parsedOptions === 'string') {
            try {
              parsedOptions = JSON.parse(parsedOptions);
            } catch (e) {
              console.error('Failed to parse field_options:', e);
            }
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
        const isLoadField = item.is_load_field === true;
        if (isLoadField) {
          if (typeof finalValue === 'object' && finalValue?.modelVersionId) {
            // 根据 modelVersionId 从 model_version_map 获取 displayName
            const parsedOptions = parseModelOptions(item.field_options);
            let displayName: string | undefined = undefined;

            if (parsedOptions) {
              const modelVersionId =
                typeof finalValue.modelVersionId === 'number'
                  ? finalValue.modelVersionId
                  : Number(finalValue.modelVersionId);

              if (!isNaN(modelVersionId)) {
                // 使用工具函数查找 displayName
                displayName = findDisplayNameByVersionId(parsedOptions, modelVersionId);
              }
            }
            // 如果找到 displayName，使用 displayName；否则使用 modelVersionId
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
          backend_id: await getValidBackendId('WEBAPP'),
          client_id: sessionStorage.getItem('LCLink'),
          suppress_preview_output: localStorage.getItem('suppress_preview_output') === 'true',
          input_values,
        },
      }).catch(err => {
        console.error('Task registration failed:', err);
        const errorMsg = err?.message || '任务创建失败,请稍后重试';
        setErrorMessage(errorMsg);
        setPreviewResult({
          type: 'error',
          message: errorMsg,
        });
        return null;
      })) as CreateTaskResponse | null;

      if (!res || res.code !== 20000) {
        return;
      }

      // 保存当前任务ID，用于后续查询结果
      if (res.data && res.data.task_id) {
        currentTaskIdRef.current = res.data.task_id;
      }

      setShowRightSidebar(true);
      setTimeout(() => {
        taskSidebarRef.current?.resetScroll();
      }, 100);
    });
  };

  const handleFork = async () => {
    if (!detailData) return;

    const endpoint = `/bizy_models/versions/${detailData.id}/fork`;

    const method = isForked ? 'DELETE' : 'POST';

    const result = await clientFetch(`/x/v1${endpoint}`, {
      method,
      body: { model_version_id: detailData.id },
    });

    if (result && result.code === 20000) {
      setDetailData((prev: any) => {
        if (!prev) return null;

        const currentForkedCount = prev.counter?.forked_count || 0;
        const newForkedCount = isForked
          ? Math.max(0, currentForkedCount - 1)
          : currentForkedCount + 1;
        return {
          ...prev,
          forked: !isForked,
          counter: {
            ...prev.counter,
            forked_count: newForkedCount,
          },
        };
      });

      if (isFromMyFork && isForked) {
        toast({
          variant: 'default',
          title: '取消收藏成功',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 3000,
        });
        const userId = useUserStore.getState().metadata?.id;
        setTimeout(() => {
          router.push(`/pc/userspace/${userId}`);
        }, 1500);
      }
    }
  };
  const handleLike = async () => {
    if (!detailData) return;

    try {
      const res = await clientFetch(`/x/v1/bizy_models/versions/${detailData.id}/like`, {
        method: 'POST',
        body: {
          model_version_id: detailData.id,
        },
      });
      if (!res || res.code !== 20000) {
        return;
      }
      setDetailData((prev: any) => {
        if (!prev) return null;

        const currentLikedCount = prev.counter?.liked_count || 0;
        const newLikedCount = prev.liked
          ? Math.max(0, currentLikedCount - 1)
          : currentLikedCount + 1;

        return {
          ...prev,
          liked: !prev.liked,
          counter: {
            ...prev.counter,
            liked_count: newLikedCount,
          },
        };
      });
    } catch (error) {
      console.error('Like操作失败:', error);
    }
  };

  const handleDeleteApp = async () => {
    if (!detailData) return;

    const res = await vConfirm('确定要删除该应用吗？删除后无法恢复。', {
      confirmText: '删除',
      cancelText: '取消',
    });

    if (!res) return;

    await clientFetch(`/x/v1/webapp/${detailData.id}`, {
      method: 'DELETE',
    });

    toast({
      title: '删除成功',
      description: '应用已删除',
      duration: 3000,
      className: 'bg-green-500/60 text-white border-green-600',
    });

    const userId = useUserStore.getState().metadata?.id;
    setTimeout(() => {
      router.push(`/pc/userspace/${userId}`);
    }, 1500);
  };

  const tagname = (tagId: string) => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    return tag?.label || tagId;
  };
  const getDetail = useCallback(async () => {
    try {
      const taskId = searchParams?.get('taskId');
      const sourceCreationId = searchParams?.get('creation_id');
      const source = searchParams?.get('source');

      let url = `/x/v1/webapp/${id}`;
      const params = new URLSearchParams();

      if (source) {
        params.append('source', source);
      }
      if (taskId) {
        params.append('task_id', taskId);
      }
      if (sourceCreationId) {
        params.append('creation_id', sourceCreationId);
      }

      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
      const res = await clientFetch(url);
      if (!res || res.code !== 20000) {
        const apiErrorMsg = res?.message || '';
        if (apiErrorMsg) {
          setPageErrorMessage(apiErrorMsg);
          showErrorToast(apiErrorMsg);
        }
        setDetailData(null);
        setInputValues([]);
        setLoading(false);
        return;
      }
      setDetailData(res.data);
      setInputValues(normalizeInputNodes(res.data.input_nodes));
      setLoading(false);
    } catch (err: any) {
      console.error(' error:', err);
      if (err?.message) {
        setPageErrorMessage(err.message);
      }
      setLoading(false);
    }
  }, [id, searchParams]);

  const runTask = (url: string) => {
    const socket = new WebSocketClient(url);
    socket.onMessage = async (message: any) => {
      if (!canParseJson(message.data)) return;
      const data = JSON.parse(message.data);

      const state = useTaskStore.getState();
      const stateTaskList = state.tasksList;
      const index = stateTaskList.findIndex((task: any) => task.id === data.progress_info?.task_id);
      if (index !== -1) {
        stateTaskList[index].progress_info = data.progress_info;
        state.setTasksList(stateTaskList);
      }
      // 更新任务的 preparingData
      if (data && ['load_start', 'load_end', 'prompt_id'].includes(data.type)) {
        const taskState = useTaskStore.getState();
        const listCopy = [...taskState.tasksList];
        let targetIndex = -1;
        const taskId = data.task_id || data.progress_info?.task_id;
        if (taskId) {
          targetIndex = listCopy.findIndex((task: any) => task.id === taskId);
        } else {
          targetIndex = listCopy.findIndex((task: any) => task.status === 'Preparing');
        }
        if (targetIndex !== -1) {
          listCopy[targetIndex] = {
            ...listCopy[targetIndex],
            preparingData: data,
          };
          taskState.setTasksList(listCopy);
        }
      }
      if (data.type == 'error' || data.type == 'execution_error') {
        if (isBalanceInsufficientPayload(data.data || {})) {
          const errorMsg = 'BZ 币余额不足，请充值后重试。';
          setErrorMessage(errorMsg);
          setPreviewResult({
            type: 'error',
            message: errorMsg,
          });
          return;
        }
        // WebSocket 错误时，显示简单提示
        const simpleErrorMsg =
          data.data.error_message || data.data.exception_message || '任务执行失败';
        setPreviewResult({
          type: 'error',
          message: simpleErrorMsg,
        });
      }
    };
  };
  const handleEditWebapp = async () => {
    if (detailData?.edit_draft_id) {
      const restore = await vConfirm('您有未发布的画布，是否帮您恢复？', {
        confirmText: '恢复',
        cancelText: '新建草稿',
        isClickMode: false,
      });
      if (restore === undefined) return;
      if (restore) {
        await toComfyui(`/pc/comfy-ui?load=local&id=${detailData.edit_draft_id}&webapp_id=${id}`, {
          method: 'push',
          router,
        });
        return;
      }
    }
    const resDraft = await clientFetch('/x/v1/comfy/draft', {
      method: 'POST',
      body: {
        name: detailData?.name,
        create_mode: 'COMMUNITY',
        bizy_model_version_id: detailData?.id,
        type: 1,
      },
    });
    if (resDraft.data && resDraft.data.id) {
      await toComfyui(`/pc/comfy-ui?load=local&id=${resDraft.data.id}&webapp_id=${id}`, {
        method: 'push',
        router,
      });
    }
  };

  useEffect(() => {
    sessionStorage.setItem('LCLink', uuid25());
    if (initialDetailData || initialError) {
      setLoading(false);
    } else {
      getDetail();
    }
    fetchDictData();

    if (initialError && !initialDetailData) {
      return;
    }

    let socket: any;

    // 加载任务列表并为有 ws_url 的任务建立 WebSocket 连接
    const loadTasksAndCheckWsUrl = async () => {
      const { getData } = useTaskStore.getState();
      await getData(1, false, ['WEBAPP']);

      const state = useTaskStore.getState();
      const stateTaskList = state.tasksList;
      const tasksWithWsUrl = stateTaskList.filter((item: TaskItem) => item.ws_url || item.wsUrl);
      for (const task of tasksWithWsUrl) {
        const wsUrl = task.ws_url || task.wsUrl;
        runTask(`${wsUrl}&token=${Cookies.get('auth_token')}&lang=zh`);
      }
    };

    isLoginPermit(() => {
      loadTasksAndCheckWsUrl();
    }, false);

    clientFetch('/x/v1/user/metadata').then(metadataResponse => {
      const userId = metadataResponse?.data?.id;
      socket = new WebSocketClient(
        `/comfy/draft/ws?userId=${userId}&type=WEBAPP&lang=zh&token=${Cookies.get('auth_token')}&client_id=${sessionStorage.getItem('LCLink')}`
      );
      socket.onMessage = async (message: any) => {
        if (!canParseJson(message.data)) return;
        const data = JSON.parse(message.data);

        const currentClientId = sessionStorage.getItem('LCLink');
        const isClientIdMatch = data.clientId == currentClientId;
        const state = useTaskStore.getState();

        const checkTaskExists = (taskId: string | number) => {
          return state.tasksList.some((task: any) => task.id === taskId);
        };

        // 处理消息：clientId 匹配或任务在当前列表中（刷新后恢复的任务）
        const shouldProcessMessage = (taskId?: string | number) => {
          if (isClientIdMatch) return true;
          if (taskId && checkTaskExists(taskId)) return true;
          return false;
        };

        // 处理进度更新：任务在列表中则更新，不检查 clientId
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

        // 处理状态更新
        if (data.status) {
          const taskId = data.taskId;
          if (taskId) {
            await useTaskStore.getState().updateTaskById(taskId, ['WEBAPP']);
            updateTaskStatus(taskId, data.status as any);
          }
          if (data.status == 'Preparing') {
            if (currentTaskIdRef.current != data.taskId) {
              return;
            }
            if (shouldProcessMessage(taskId)) {
              setErrorMessage(''); // 清空旧错误
              setPreviewResult('loading'); // 保持或恢复加载动画
              runTask(
                `${data.wsUrl}&token=${Cookies.get('auth_token')}&lang=zh&client_id=${sessionStorage.getItem('LCLink')}`
              );
            }
          }

          if (data.status == 'Failed') {
            // 任务失败时，使用创建任务时保存的 taskId 从 store 获取详细错误信息
            const myTaskId = currentTaskIdRef.current;
            if (myTaskId) {
              if (myTaskId != data.taskId) return;
              const taskDetail = getTaskDetailFromStore(myTaskId);
              const errorMsg = taskDetail?.outputs?.[0]?.error_msg || data.message || '运行失败';
              setErrorMessage(errorMsg);
              setPreviewResult({
                type: 'error',
                message: errorMsg,
              });
              // 清空任务ID
              currentTaskIdRef.current = null;
            }
          }

          if (data.status == 'Success') {
            if (data.clientId != currentClientId) {
              return;
            }
            // 任务成功时，使用创建任务时保存的 taskId 从 store 获取结果
            const myTaskId = currentTaskIdRef.current;
            if (myTaskId) {
              if (myTaskId != data.taskId) return;
              const taskDetail = getTaskDetailFromStore(myTaskId);
              // 只有当这是最后一个运行中的任务结束时，才根据其结果关闭 Loading
              //   if (isAllTasksFinished()) {
              if (taskDetail && (taskDetail.status == 'Success' || taskDetail.status == 'Failed')) {
                if (taskDetail && taskDetail.outputs && taskDetail.outputs.length > 0) {
                  setPreviewResult(taskDetail.outputs);
                } else {
                  setPreviewResult({
                    type: 'error',
                    message: (
                      <div className="text-red-500">
                        <p className="w-full mb-2 font-bold text-center">【没有生成结果】</p>
                        <p className="w-full mb-2 text-sm text-center">
                          本次运行未产生任何生成结果，通常是任务设置或参数错误导致。
                        </p>
                        <p className="w-full mb-2 text-sm text-center">
                          调整参数或关闭「屏蔽Preview节点出图」后再跑一次看看吧！
                        </p>
                      </div>
                    ),
                  });
                }
              }
              // 清空任务ID
              currentTaskIdRef.current = null;
              setTimeout(() => {
                taskSidebarRef.current?.resetScroll();
              }, 100);
            }
          }
        }

        // 其他消息：clientId 不匹配则忽略（保持多页签隔离）
        if (!isClientIdMatch) {
          return;
        }
      };
    });
    return () => {
      if (socket && socket.close) {
        socket.close();
      }
    };
  }, [id, getDetail, fetchDictData, initialDetailData, initialError]);

  const StatItem = ({
    icon,
    className,
    count,
    onClick,
  }: {
    icon: any;
    className?: string;
    count?: number;
    alt: string;
    onClick?: () => void;
  }) => (
    <div
      className={`bg-slate-800 cursor-pointer rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px] ${className}`}
      onClick={onClick}
    >
      {icon}
      <span className="text-xs">{formatCoinAmount(count ?? 0)}</span>
    </div>
  );
  if (loading)
    return (
      <div className="w-full h-screen flex items-center justify-center flex-col">
        <span className="text-white w-full text-center">加载中...</span>
      </div>
    );
  if (!detailData)
    return (
      <>
        <div className="w-full h-screen flex items-center justify-center flex-col">
          {pageErrorMessage || initialError ? (
            <>
              <CircleAlert className="w-12 h-12 text-red-400 mb-4" />
              <span className="text-white w-full text-center text-lg">
                {pageErrorMessage || getAppDetailErrorMessage(initialError)}
              </span>
              <Button
                variant="outline"
                onClick={() => {
                  const creationId = searchParams?.get('creation_id');
                  if (creationId) {
                    router.push(`/creation?creationId=${creationId}`);
                  } else {
                    router.back();
                  }
                }}
                className="mt-4"
              >
                返回应用
              </Button>
            </>
          ) : (
            <>
              <span className="text-white w-full text-center">{getAppDetailErrorMessage()}</span>
              <Button
                variant="outline"
                onClick={() => router.push('/community/app')}
                className="mt-4"
              >
                返回应用列表
              </Button>
            </>
          )}
        </div>
      </>
    );

  // 检查是否为可预览的媒体文件（图片或视频）
  const isPreviewableMedia = (url: string) => {
    const extMatch = url.match(/\.([^./?#]+)(?=[?#]|$)/);
    if (!extMatch) return false;
    const ext = '.' + extMatch[1];
    return isImageFile(ext) || isVideoFile(ext);
  };
  return (
    <>
      <div className="w-full h-[calc(100vh-64px)] overflow-hidden box-border p-4 flex gap-6">
        <div
          className={`w-1/4 min-w-[440px] flex flex-col gap-4 h-full ${isFromMy ? 'w-1/2' : ''}`}
        >
          <div className="bg-slate-900 p-4 rounded-md h-[180px] flex-shrink-0">
            <div className="flex items-center justify-between">
              <p className="text-slate-100 text-lg font-bold">{detailData && detailData.name}</p>
              {detailData.tags && detailData.tags.length > 0 && (
                <span className="bg-rose-600 overflow-hidden rounded-md rounded-bl-none px-1 text-sm">
                  {tagname(detailData.tags[0])}
                </span>
              )}

              {detailData?.source === 'my' && !isFromMyFork && (
                <div className="flex flex-row">
                  <VTooltip content="编辑应用">
                    <Button
                      onClick={handleEditWebapp}
                      className="flex items-center gap-2 justify-center"
                      variant="ghost"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  </VTooltip>
                  <VTooltip content="删除应用">
                    <Button
                      onClick={handleDeleteApp}
                      className="flex items-center gap-2 justify-center"
                      variant="ghost"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </VTooltip>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {detailData &&
                detailData.tags &&
                detailData.tags.map((tag: any, index: number) => {
                  if (index == 0) return;
                  return (
                    <span key={index} className="text-sm p-1 px-2 bg-slate-800 rounded-sm">
                      {tagname(tag)}
                    </span>
                  );
                })}
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2">
                <StatItem
                  icon={<Play className="w-3 h-3" />}
                  className="hover:text-[#02F5F6]"
                  count={(detailData && detailData.counter && detailData.counter.used_count) || 0}
                  alt="Play Count"
                />
                <StatItem
                  icon={<Star className="w-3 h-3" />}
                  className={`hover:text-[#FF9175] ${isForked ? 'text-[#FF9175]' : ''}`}
                  count={(detailData && detailData.counter && detailData.counter.forked_count) || 0}
                  onClick={() => isLoginPermit(handleFork)}
                  alt="Fork Count"
                />
                <StatItem
                  icon={<ThumbsUp className="w-3 h-3" />}
                  className={`hover:text-[#FFE501] ${isLiked ? 'text-[#FFE501]' : ''}`}
                  count={(detailData && detailData.counter && detailData.counter.liked_count) || 0}
                  onClick={() => isLoginPermit(handleLike)}
                  alt="Like Count"
                />
              </div>
              <div className="flex items-center gap-2">
                {(detailData?.ref_bizy_model_id || 0) > 0 && (
                  <VTooltip content="查看工作流">
                    <Button
                      onClick={() =>
                        window.open(
                          `/community/models/publicity/${detailData.ref_bizy_model_id}`,
                          '_blank'
                        )
                      }
                      variant="outline"
                      size="sm"
                      className="bg-[#6E29F6] hover:bg-[#6E29F6]/80 text-white "
                    >
                      <Workflow className="w-3 h-3 mr-1" />
                      工作流
                    </Button>
                  </VTooltip>
                )}
                <CodeDisplay
                  web_app_id={detailData.id}
                  inputValues={inputValues}
                  className="bg-[#6E29F6] hover:bg-[#6E29F6]/80"
                />
                {(detailData?.source === 'my' || detailData?.source === 'my_fork') &&
                  !detailData?.mcp_id && (
                    <VTooltip content="发布为MCP">
                      <Button
                        onClick={() => {
                          router.push(`/pc/publish/mcp?id=${id}`);
                        }}
                        variant="outline"
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white border-green-600"
                      >
                        <Image src={McpIcon} alt="MCP" className="w-3 h-3 mr-1" />
                        MCP
                      </Button>
                    </VTooltip>
                  )}
                {detailData?.mcp_id && (
                  <VTooltip content="查看MCP">
                    <Button
                      onClick={() => {
                        router.push(`/community/mcp/${detailData.mcp_id}`);
                      }}
                      variant="outline"
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                    >
                      <Image src={McpIcon} alt="MCP" className="w-3 h-3 mr-1" />
                      MCP
                    </Button>
                  </VTooltip>
                )}
              </div>
            </div>
            <p className="mt-4 text-slate-400 ml-1">
              基础模型: {detailData && detailData.base_model}
            </p>
          </div>

          <UserInfoCard
            userId={(isFromMyFork ? detailData.original_user_id : detailData.user_id) || ''}
            name={(isFromMyFork ? detailData.original_user_name : detailData.user_name) || ''}
            avatar={(isFromMyFork ? detailData.original_user_avatar : detailData.user_avatar) || ''}
            subText={
              <span className="text-slate-400 text-xs">
                发布时间: {detailData && detailData.created_at}
              </span>
            }
            initialFollowed={
              isFromMyFork ? detailData.original_user_followed : detailData.user_followed
            }
            avatarSize={40}
          />

          <div className="bg-slate-900 p-4 rounded-md flex flex-col min-h-0 flex-1">
            <div className="flex-1 overflow-y-auto -mr-3 pr-3 scrollbar-hidden">
              {inputValues &&
                inputValues.length > 0 &&
                inputValues.map((item: any, index: number) => (
                  // <div
                  //   key={index}
                  //   className="pb-4"
                  //   hidden={
                  //     item.node_name?.includes('NanoBanana') && item.field_name === 'inputcount'
                  //   }
                  // >
                  <div key={index} className="pb-4">
                    <div className="pb-2 flex items-center gap-2">
                      <p>{item.field_label}</p>
                      {item.field_tooltip && (
                        <VTooltip content={item.field_tooltip}>
                          <Info className="w-4 h-4 text-gray-400 hover:text-gray-300 cursor-help" />
                        </VTooltip>
                      )}
                    </div>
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
                      }}
                      onChange={e => {
                        setInputValues((prev: any) => {
                          const newValues = [...prev];

                          newValues[index] = {
                            ...newValues[index],
                            field_value: e,
                          };
                          return newValues;
                        });
                        // 只通过 onChange 判断上传状态：blob: 代表上传中
                        const valueToCheck =
                          e && typeof e === 'object' && 'value' in e ? e.value : e;
                        if (typeof valueToCheck === 'string' && valueToCheck.startsWith('blob:')) {
                          setIsAnyUploading(true);
                        } else {
                          // 若不是 blob，扫描是否仍有其他未完成项
                          const hasBlob = (inputValues || []).some((v: any) => {
                            return (
                              typeof v?.field_value === 'string' &&
                              v.field_value.startsWith('blob:')
                            );
                          });
                          setIsAnyUploading(hasBlob);
                        }
                      }}
                      key={index}
                      disabled={false} // 只用于展示，不允许编辑
                      className="w-full"
                    />
                  </div>
                ))}
            </div>

            <div className="flex gap-2 h-10 w-full py-2 flex-shrink-0">
              {detailData.workflow_id && (
                <Button
                  onClick={async () => {
                    await toComfyui(`/pc/comfy-ui?load=local&id=${detailData.draft_id}`, {
                      method: 'push',
                      router,
                    });
                  }}
                  variant={'outline'}
                  className="hover:bg-slate-800/50 w-24"
                >
                  <Workflow className="w-4 h-4" />
                  工作流
                </Button>
              )}
              {isAnyUploading ? (
                <div className="w-full h-10 flex items-center justify-center rounded-md bg-slate-700/70 text-white opacity-80 cursor-not-allowed">
                  上传中...
                </div>
              ) : (
                <RunWithQueueButton onRun={handleRun} type="WEBAPP" className="flex-1" />
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 relative h-full overflow-hidden">
          <div
            ref={mainScrollRef}
            className="h-full overflow-y-auto scrollbar-hidden flex flex-col gap-4 px-4"
          >
            {detailData?.intro && (
              <div className="relative w-full shrink-0 h-[180px]">
                <div
                  className={`bg-slate-900 p-4 rounded-md w-full transition-all duration-300 ease-in-out flex flex-col overflow-hidden ${
                    bigMarkdownHeight ? 'absolute left-0 right-0 top-0 z-20 max-h-[80vh]' : 'h-full'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between mb-2 flex-shrink-0 ${showExpandButton ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
                    onClick={() => {
                      if (showExpandButton) {
                        setBigMarkdownHeight(!bigMarkdownHeight);
                        if (bigMarkdownHeight && contentRef.current) {
                          contentRef.current.scrollTo(0, 0);
                        }
                      }
                    }}
                  >
                    <p className="text-lg font-bold">使用指南</p>
                    {showExpandButton && (
                      <VTooltip content={bigMarkdownHeight ? '收起' : '展开'}>
                        <div className="p-1 hover:bg-slate-800 rounded-full transition-all duration-300">
                          <ChevronsRight
                            className={`w-5 h-5 transition-transform duration-300 ${
                              bigMarkdownHeight ? '-rotate-90' : 'rotate-90'
                            }`}
                          />
                        </div>
                      </VTooltip>
                    )}
                  </div>
                  <div
                    ref={contentRef}
                    className={`flex-1 scrollbar-hidden -mr-4 pr-4 relative markdown-content-wrapper ${
                      bigMarkdownHeight ? 'overflow-y-auto' : 'overflow-hidden'
                    }`}
                  >
                    {children && detailData.intro === initialDetailData?.intro ? (
                      children
                    ) : (
                      <MarkdownEditor
                        previewMode={true}
                        value={detailData.intro}
                        onChange={() => {}}
                        className="w-full bg-transparent"
                      />
                    )}
                  </div>
                  {/* 修复MarkdownEditor底部padding问题，使内容的高度为真正的元素高度 */}
                  <style
                    dangerouslySetInnerHTML={{
                      __html: `
                  .markdown-content-wrapper .wmde-markdown {
                    padding-bottom: 0 !important;
                  }
                  .markdown-content-wrapper .wmde-markdown.wmde-markdown-color {
                    padding: 10px 20px 0 20px !important;
                  }
                `,
                    }}
                  />
                </div>
              </div>
            )}
            <div className="w-full flex-1 flex flex-col min-h-[calc(100vh-290px)] rounded-xl overflow-hidden">
              {previewResult === '' && detailData?.cover_urls?.[0] && (
                <MediaSwiper
                  coverUrls={detailData.cover_urls || []}
                  alt={detailData?.name || 'Preview'}
                  slidesPerView={1}
                  noBg={true}
                />
              )}
              {previewResult === 'loading' && (
                <div className="w-full flex-1 flex items-center justify-center min-h-[400px]">
                  <video
                    src="/createImageLoading.mp4"
                    className="animate-pulse w-[30%] h-[30%]"
                    autoPlay
                    loop
                    muted
                    preload="metadata"
                  />
                </div>
              )}
              {previewResult && previewResult.type == 'error' && (
                <div className="w-full flex-1 flex flex-col items-center justify-center min-h-[400px] px-10">
                  <div className="text-red-500 text-center whitespace-pre-wrap font-mono text-sm leading-relaxed">
                    {previewResult.message ? previewResult.message : '任务执行失败'}
                  </div>
                  {errorMessage && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowErrorDialog(true);
                      }}
                      className="mt-4 cursor-pointer flex items-center justify-center h-12 shrink-0 border-red-500/50 hover:bg-red-500/10"
                    >
                      <CircleAlert className="w-6 h-6 " />
                    </Button>
                  )}
                </div>
              )}
              {Array.isArray(previewResult) &&
                previewResult.length > 0 &&
                (() => {
                  // 过滤出只包含图片和视频的结果
                  const previewableResults = previewResult.filter(
                    (item: any) => item.object_url && isPreviewableMedia(item.object_url)
                  );
                  return previewableResults.length > 0 ? (
                    <div className="w-full">
                      <div className="relative">
                        <Carousel onSlideChange={setCurrentImageIndex}>
                          <CarouselContent>
                            {previewableResults.map((item: any, index: number) => (
                              <CarouselItem key={index}>
                                <MemoizedPreviewMedia
                                  mediaUrl={item.object_url}
                                  alt={detailData?.name || 'Preview'}
                                />
                              </CarouselItem>
                            ))}
                          </CarouselContent>
                          {previewableResults.length > 1 && (
                            <>
                              <CarouselPrevious className="left-4" />
                              <CarouselNext className="right-4" />
                              <div className="absolute left-1/2 top-[calc(100vh-300px)] -mt-10 -translate-x-1/2 -translate-y-1/2 text-white text-sm bg-black/70 px-4 py-2 rounded-md">
                                {currentImageIndex + 1} / {previewableResults.length}
                              </div>
                            </>
                          )}
                        </Carousel>
                      </div>
                    </div>
                  ) : null;
                })()}
            </div>
            <ReturnImagesSection bizyModelVersionId={detailData.id} />
          </div>
          <ScrollToReturnImages containerRef={mainScrollRef} className="right-0 bottom-6" />
        </div>
        <TaskSidebar
          showRightSidebar={showRightSidebar}
          setShowRightSidebar={setShowRightSidebar}
          type="WEBAPP"
          ref={taskSidebarRef}
        />
      </div>
      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="max-w-[80vw] max-h-[90vh] bg-black p-0 border-slate-800">
          <DialogTitle className="p-4 border-b border-slate-800 flex items-center gap-2">
            <CircleAlert className="w-5 h-5 text-red-500" />
            工作流错误日志详情
          </DialogTitle>
          <div className="p-6 overflow-y-auto h-[calc(90vh-120px)] scrollbar-hidden bg-slate-950/50">
            <pre className="text-red-400 font-mono text-sm leading-relaxed whitespace-pre-wrap break-all selection:bg-red-500/30">
              {errorMessage}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
      {creationDetailId && (
        <div className="fixed inset-0 z-[100] w-screen h-screen bg-black">
          <CreationDetail id={Number(creationDetailId)} isModal={true} />
        </div>
      )}
    </>
  );
}
