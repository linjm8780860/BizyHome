'use client';
import { useRef, useEffect, useState, useMemo } from 'react';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTaskStore } from '@/store/taskStore';
import { downloadJson } from '@/utils/downloadJson';
import ComfyUIHeader from './ComfyUIHeader';

import { useToast } from '@/components/ui/use-toast';
import TaskSidebar, { TaskSidebarRef } from '@/components/pc/models/TaskSidebar';
import { WebSocketClient } from '@/utils/socket';

import { LoaderCircle } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { useQueueStore } from '@/store/queueStore';
import { useWorkflowInfoStore } from '@/store/workflowInfoStore';
import { isLoginPermit, uuid25 } from '@/utils/utils';
import { useUiStore } from '@/store/uiStore';
import ExportDialog, { ExportDialogRef } from '@/components/pc/models/ExportDialog';
import PublishWorkflowDialog from '@/components/pc/models/PublishWorkflowDialog';
import PublishChoiceDialog from '@/components/pc/models/PublishChoiceDialog';
import ErrorPage from './ErrorPage';

import { validateAndConfirmPublish } from '@/utils/publishValidation';
import { showToast } from '@/utils/toast';
import { triggerErrorTour } from '@/hooks/useErrorToor';
import DialogManager from '@/components/pc/dialog/DialogManager';
import { useDialogState } from '@/store/useDialogStore';
import PricingDialog from '@/components/pc/modelzoo/PricingDialog';

export default function ComfyUiPage() {
  const ref = useRef<HTMLIFrameElement>(null);
  const taskSidebarRef = useRef<TaskSidebarRef>(null);
  const exportDialogRef = useRef<ExportDialogRef>(null);
  const [iframeSrc, setIframeSrc] = useState('');
  const searchParams = useSearchParams();
  const modelId = searchParams?.get('modelId');
  const editType = searchParams?.get('editType');
  const [showEditWorkflowDialog, setShowEditWorkflowDialog] = useState(editType === 'workflow');
  const iframeReady = useRef(false);
  const iframeLoaded = useRef(false);
  const [pendingWorkflowUrl, setPendingWorkflowUrl] = useState<string | null>(null);
  const [pricingEndpoint, setPricingEndpoint] = useState<string | null>(null);
  const [pricingOpen, setPricingOpen] = useState(false);

  const router = useRouter();
  const { toast } = useToast();
  const workflowId = searchParams?.get('id');
  const webappId = searchParams?.get('webapp_id');
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [iframeLoadedOver, setIframeLoadedOver] = useState(false);
  const { fetchUserMetadata } = useUserStore();

  const { getValidBackendId, initializeQueue } = useQueueStore();
  const { openDialog } = useDialogState();
  // 初始化队列数据
  useEffect(() => {
    initializeQueue('ONLINE_COMFYUI');
  }, [initializeQueue]);

  // 直接从 store 的状态中获取数据，避免调用 getSelection 方法导致无限循环
  const selections = useQueueStore(state => state.selections);
  const queueDataMap = useQueueStore(state => state.queueData);

  // 使用 useMemo 缓存计算结果，避免每次渲染都创建新对象
  const queueSelection = useMemo(() => {
    return (
      selections['ONLINE_COMFYUI'] || {
        queueType: 'share' as const,
        queueId: undefined,
        autoMode: true,
      }
    );
  }, [selections]);

  const queueData = useMemo(() => {
    return queueDataMap['ONLINE_COMFYUI'] || null;
  }, [queueDataMap]);
  // 添加发布选择对话框状态
  const [showPublishChoiceDialog, setShowPublishChoiceDialog] = useState(false);
  // 添加 ExportDialog 相关状态
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [isExportMode, setIsExportMode] = useState(false);
  // 添加应用信息状态
  const [appInfo, setAppInfo] = useState<any>(null);
  // 发布相关弹窗状态
  const [showPublishWorkflowDialog, setShowPublishWorkflowDialog] = useState(false);
  const [publishWorkflowDetail, setPublishWorkflowDetail] = useState<any>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const [iframeError, setIframeError] = useState(false);
  const handshakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const LOAD_TIMEOUT_MS = 80000;
  const HANDSHAKE_TIMEOUT_MS = 80000;
  // 判断编辑状态
  const isEditAppMode = !!webappId; // 编辑应用状态
  const isEditWorkflowMode = editType === 'workflow'; // 编辑工作流状态

  // 从 taskStore 获取 postMessage 相关方法
  const {
    setIframeRef,
    postMessage,
    postMessageSafely,
    loadWorkflowFromUrl,
    loadWorkflowFromUrlAsync,
    runWorkflow,
    setWorkflowJsonName,
    clickAssistant,
    fitView,
  } = useTaskStore();
  // 设置 iframe ref 到 store
  useEffect(() => {
    setIframeRef(ref);
  }, [setIframeRef]);

  const clearIframeSafetyTimers = () => {
    if (handshakeTimeoutRef.current) {
      clearTimeout(handshakeTimeoutRef.current);
      handshakeTimeoutRef.current = null;
    }
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const handleMessage = async (event: MessageEvent) => {
    // 检查消息是否来自正确的 iframe
    if (event.source !== ref.current?.contentWindow) {
      return;
    }

    // 监听 openLogin 消息，打开登录弹框
    if (event.data && event.data.type === 'openLogin') {
      useUiStore.getState().openLoginDialog();
      return;
    }

    if (event.data && event.data.type === 'openPricingDialog') {
      setPricingEndpoint(event.data.endpoint);
      setPricingOpen(true);
      return;
    }

    if (event.data && event.data.type === 'collapseParamSelector') {
      exportDialogRef.current?.collapseParamSelector();
    }
    if (event.data.type === 'iframeReady') {
      clearIframeSafetyTimers();
      setIframeError(false);
      handleIframeLoad();

      // 如果没有需要加载的工作流，直接设置加载完成
      const loadParam = searchParams?.get('load');
      const idParam = searchParams?.get('id');
      if (!loadParam || !idParam) {
        setIframeLoadedOver(true);
      }

      // TODO : 目前先注释掉，直接掐死新画布的websocket 回显。待后续方案敲定

      // 查看tasklist是否有正在运行的任务，如果有，则自动运行
      // const state = useTaskStore.getState();
      // const stateTaskList = state.tasksList;
      // const tasksWithWsUrl = stateTaskList.filter((item: any) => item.ws_url || item.wsUrl);
      // for (const task of tasksWithWsUrl) {
      //   const wsUrl = task.ws_url || task.wsUrl;
      //   postMessage('customSocket', {
      //     url: `${wsUrl}&token=${Cookies.get('auth_token')}&lang=zh`,
      //   });
      // }
    }
    // 收到消息时，标记iframe已准备好接收消息
    if (!iframeReady.current) {
      iframeReady.current = true;

      // 延迟一点时间确保 iframe 完全准备好
      setTimeout(() => {
        fetchUserMetadata().then(e => {
          postMessage('setCookie', {
            name: 'user_id',
            value: e?.id,
            days: 30,
          });
          if (e?.online_tester) {
            postMessage('setCookie', {
              name: 'abtest',
              value: 'bza-849c108f-3d91-4600-ae04-65e6d0bc1345',
              days: 1,
              domain: '.bizyair.cn',
            });
          } else {
            postMessage('removeCookie', {
              name: 'abtest',
              domain: '.bizyair.cn',
            });
          }
        });
      }, 100);
    }

    // 监听发布模式状态变化
    if (event.data && event.data.type === 'EXPORT_MODE_CHANGED') {
      setIsExportMode(event.data.enabled);
    }

    // 处理文件上传相关错误提示
    if (event.data && event.data.type === 'FILE_UPLOAD_ERROR') {
      toast({
        title: '上传失败',
        description: event.data.error || '文件上传失败',
        className: 'bg-red-500/60 text-white border-red-600',
        duration: 3000,
      });
    }
    // Canvas错误
    if (event.data && event.data.type === 'Canvas_ERROR') {
      toast({
        title: event.data.title,
        description: event.data.error || '文件上传失败',
        className: 'bg-red-500/60 text-white border-red-600',
        duration: 3000,
      });
    }
    // 工作流保存结果
    if (event.data && event.data.type === 'workflowSaved') {
      if (event.data.success) {
        console.log('checksum变化 workflowSaved', event.data);
        if (event.data.content_key) {
          useWorkflowInfoStore
            .getState()
            .setWorkflowInfo(
              event.data.checksum,
              event.data.content_key,
              event.data.md5Hash ?? null
            );
        }
        if (!event.data.silent) {
          toast({
            title: '保存成功',
            className: 'bg-green-500/60 text-white border-green-600',
            duration: 3000,
          });
        }
      } else {
        toast({
          title: '保存失败',
          description: event.data.error,
          className: 'bg-red-500/60 text-white border-red-600',
          duration: 3000,
        });
      }
      return;
    }
    // 父窗口代理下载
    if (event.data && event.data.type === 'requestDownload') {
      const { data, filename } = event.data.payload || {};
      if (data) {
        downloadJson(data, filename);
      }
      return;
    }
    // 任务创建结果
    if (event.data && event.data.type === 'taskCreated') {
      if (event.data.success) {
        setShowRightSidebar(true);
        useTaskStore.getState().getData();
        setTimeout(() => taskSidebarRef.current?.resetScroll(), 100);
      } else {
        toast({
          title: '运行失败',
          description: event.data.error,
          className: 'bg-red-500/60 text-white border-red-600',
          duration: 3000,
        });
      }
      return;
    }
    //工作流加载完成后 适配视图 第一层在dom渲染完成后执行，第二层在异步等渲染完成后执行
    const scheduleFitView = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fitView();
        });
      });
    };

    // 处理iframe返回的结果
    if (event.data && event.data.type === 'functionResult') {
      if (event.data.method === 'ctrlEnter') {
        callCustomSocket();
      }
      // 处理 "Run to here" 命令拦截
      if (event.data.method === 'runToHere') {
        const { executionIds } = event.data.result || {};
        handleRunToHere(executionIds);
      }
      // 监听 saveAndSwitch 事件
      if (event.data.method === 'saveAndSwitch') {
        const success = !!event.data.result?.success;
        if (success) {
          useQueueStore.getState().executePendingSwitchTask();
        }
      }
      if (event.data.method === 'progress_info_change') {
        const state = useTaskStore.getState();
        const stateTaskList = state.tasksList;
        const index = stateTaskList.findIndex(
          (task: any) => task.id && event.data.result && task.id === event.data.result.task_id
        );
        if (index !== -1) {
          stateTaskList[index].progress_info = event.data.result;
          state.setTasksList(stateTaskList);
        }
      }
      if (event.data.method === 'toPublish') {
        setShowPublishChoiceDialog(true);
      }
      if (event.data.method === 'convertNodeFormat') {
        if (!event.data.result?.success) {
          toast({
            title: '转换失败',
            description: event.data.result?.error || '工作流数据无效',
            className: 'bg-red-500/60 text-white border-red-600',
            duration: 3000,
          });
          return;
        }
        showToast({
          title: '转换成功',
          description: event.data.result?.isBizyAir
            ? '已成功转换为BizyAir节点'
            : '已成功转换为ComfyUI节点',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 1000,
        });
      }
      if (event.data.method === 'loadWorkflow') {
        if (webappId) {
          clientFetch(`/x/v1/webapp/${webappId}?source=my`).then(res => {
            if (res.data) {
              setAppInfo(res.data);
            }
          });
        }
        // loadWorkflow 完成后设置加载完成状态
        setIframeLoadedOver(true);
        scheduleFitView();
        const handleInitialChecksum = (event: MessageEvent) => {
          if (
            event.data &&
            event.data.type === 'functionResult' &&
            event.data.method === 'getWorkflowNotSave'
          ) {
            window.removeEventListener('message', handleInitialChecksum);
            const checksum = event.data.result?.checksum;
            console.log('checksum变化 getWorkflowNotSave load', checksum);
          }
        };
        window.addEventListener('message', handleInitialChecksum);
        postMessage('getWorkflowNotSave', {});
        // 添加超时保护
        setTimeout(() => {
          window.removeEventListener('message', handleInitialChecksum);
        }, 5000);
      }
      // 处理hookLoadImage完成的消息
      if (event.data.method === 'hookLoadImageCompleted') {
        const handleWorkflowUpdate = (event: MessageEvent) => {
          if (
            event.data &&
            event.data.type === 'functionResult' &&
            event.data.method === 'getWorkflowNotSave'
          ) {
            window.removeEventListener('message', handleWorkflowUpdate);
            const checksumResult = event.data.result;
            const checksumValue =
              typeof checksumResult === 'string' ? checksumResult : checksumResult?.checksum;
            if (checksumValue) {
              console.log('checksum变化 handleWorkflowUpdate loadimage', checksumValue);
            }
          }
        };
        window.addEventListener('message', handleWorkflowUpdate);
        postMessage('getWorkflowNotSave', {});
        // 设置超时，避免无限等待
        setTimeout(() => {
          window.removeEventListener('message', handleWorkflowUpdate);
        }, 3000);
      }
      if (event.data.method === 'preparingStatus') {
        const state = useTaskStore.getState();
        const stateTaskList = [...state.tasksList]; // 创建新数组以触发更新

        // 优先使用 task_id 查找任务，如果没有则更新最新的 Preparing 状态任务
        let targetIndex = -1;
        if (event.data.result?.task_id) {
          // 如果消息中包含 task_id，根据 task_id 查找
          targetIndex = stateTaskList.findIndex(
            (task: any) => task.id === event.data.result.task_id
          );
        } else {
          targetIndex = stateTaskList.findIndex((task: any) => task.status === 'Preparing');
        }

        if (targetIndex !== -1) {
          stateTaskList[targetIndex] = {
            ...stateTaskList[targetIndex],
            preparingData: event.data.result,
          };
          // 使用 setTasksList 方法更新状态
          state.setTasksList(stateTaskList);
        } else {
          console.warn('⚠️ [ComfyUI] 未找到对应的任务进行更新');
        }
      }
    }
  };
  // 添加监听来自iframe的消息
  useEffect(() => {
    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 当iframe加载完成且准备好接收消息时，处理待加载的工作流
  useEffect(() => {
    if (iframeReady.current && iframeLoaded.current && pendingWorkflowUrl) {
      loadWorkflowFromUrl(pendingWorkflowUrl);
      setPendingWorkflowUrl(null);
    }
  }, [pendingWorkflowUrl, loadWorkflowFromUrl]);

  // 监听队列选择变化，动态更新 iframe src
  useEffect(() => {
    // 等待队列数据加载完成后再设置 iframe src
    if (!queueData) {
      return;
    }

    let newIframeSrc = '';
    let configUrl = '';
    // 根据环境变量判断域名
    const isUat = process.env.NEXT_PUBLIC_ENV === 'uat';
    const comfyDomain = isUat ? 'comfy-uat.bizyair.cn' : 'comfy.bizyair.cn';

    // 设置实例的辅助函数
    const setInstance = (instance: any) => {
      console.log('切换到实例', instance);
      if (instance) {
        const iframeUrl = new URL(`https://${instance.instance_id}.${comfyDomain}/`);
        if (instance.ready_at) {
          iframeUrl.searchParams.set('extv', String(instance.ready_at));
        }
        newIframeSrc = iframeUrl.toString();
        configUrl = instance.config_url ? `${instance.config_url}?t${Date.now()}` : '';
      }
    };
    // 获取共享队列实例
    const getShareInstance = () => {
      const shareList = queueData?.share || [];
      return shareList.length > 0 ? shareList[0] : null;
    };

    if (queueSelection.queueType === 'share') {
      // 共享队列
      setInstance(getShareInstance());
    } else if (queueSelection.queueType === 'on_demand') {
      // 专属队列
      const onDemandList = queueData?.on_demand || [];
      let targetInstance = null;

      if (queueSelection.autoMode) {
        // Auto 模式：使用第一个专属实例
        targetInstance = onDemandList.length > 0 ? onDemandList[0] : null;
      } else if (queueSelection.queueId) {
        // 手动选择专属实例
        targetInstance =
          onDemandList.find((item: any) => item.id === queueSelection.queueId) || null;
      }

      // 如果没有找到专属实例，回退到共享队列
      setInstance(targetInstance || getShareInstance());
    }
    // 设置 config_url Cookie（会话 Cookie）
    if (configUrl) {
      if (location.host.search('bizyair') != -1) {
        Cookies.set('config_url', configUrl, {
          domain: '.bizyair.cn',
        });
      } else {
        Cookies.set('config_url', configUrl);
      }
    }
    // 添加时间戳参数
    if (newIframeSrc) {
      const timestamp = parseInt(new Date().getTime() / 3600 / 24 / 1000 + '');
      const iframeUrl = new URL(newIframeSrc);
      iframeUrl.searchParams.set('t', String(timestamp));
      newIframeSrc = iframeUrl.toString();
      setIframeSrc(newIframeSrc);
    }
  }, [queueSelection, queueData]);

  useEffect(() => {
    iframeReady.current = false;
    iframeLoaded.current = false;
    setIframeError(false);
    clearIframeSafetyTimers();
    setIframeLoadedOver(false);
    if (iframeSrc) {
      // 80秒加载超时：检测 iframe 是否能加载
      loadTimeoutRef.current = setTimeout(() => {
        if (!iframeLoaded.current && !iframeReady.current) {
          setIframeError(true);
          setIframeLoadedOver(true);
        }
      }, LOAD_TIMEOUT_MS);

      // 30秒兜底超时：防止 Loading 永远显示
      fallbackTimerRef.current = setTimeout(() => {
        if (!iframeReady.current) {
          setIframeError(true);
        }
        setIframeLoadedOver(true);
      }, 30000);
    }
    return () => clearIframeSafetyTimers();
  }, [iframeSrc]);

  useEffect(() => {
    sessionStorage.setItem('LCLink', uuid25());
    // 初始 iframe src 将由上面的 useEffect 设置
    let socket: any;
    clientFetch('/x/v1/user/metadata').then(metadataResponse => {
      const userId = metadataResponse?.data?.id;
      socket = new WebSocketClient(
        `/comfy/draft/ws?userId=${userId}&type=ONLINE_COMFYUI&lang=zh&token=${Cookies.get('auth_token')}`
      );
      socket.onReconnect = () => {
        useTaskStore.getState().getData();
      };
      socket.onMessage = async (message: any) => {
        const data = JSON.parse(message.data);
        if (data.status) {
          // 当收到消息且有taskId时，更新对应任务
          if (data.taskId) {
            useTaskStore.getState().updateTaskById(data.taskId);
          }
        }
        if (data.status == 'Preparing') {
          if (data.clientId == sessionStorage.getItem('LCLink')) {
            postMessage('customSocket', {
              url: `${data.wsUrl}&token=${Cookies.get('auth_token')}&lang=zh`,
            });
          }
        }
        if (data.status == 'Failed') {
          // 这里给store添加一个toor的状态 来控制任务列表的聚焦
          triggerErrorTour();
          exportDialogRef.current?.collapseParamSelector();
        }
        if (data.status == 'Success') {
          const handleSuccessChecksum = (event: MessageEvent) => {
            if (
              event.data &&
              event.data.type === 'functionResult' &&
              event.data.method === 'getWorkflowNotSave'
            ) {
              window.removeEventListener('message', handleSuccessChecksum);
              const checksum = event.data.result?.checksum;
              console.log('checksum变化 handleSuccessChecksum success', checksum);
              console.log('运行成功后 checksum:', checksum);
            }
          };
          window.addEventListener('message', handleSuccessChecksum);
          postMessage('getWorkflowNotSave', {});
          // 添加超时保护
          setTimeout(() => {
            window.removeEventListener('message', handleSuccessChecksum);
          }, 5000);
        }
      };
    });

    return () => {
      if (socket && socket.close) {
        socket.close();
      }
      // 组件卸载时安全地清空画布
      postMessageSafely('clearCanvas', {}, false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const callCustomSocket = async () => {
    const backendId = await getValidBackendId('ONLINE_COMFYUI');
    runWorkflow({
      workflowId: workflowId || '',
      backendId,
      clientId: sessionStorage.getItem('LCLink') || undefined,
      suppress_preview_output: localStorage.getItem('suppress_preview_output') === 'true',
    });
  };

  // 处理 "Run to here" 功能
  const handleRunToHere = async (executionIds: string[]) => {
    const backendId = await getValidBackendId('ONLINE_COMFYUI');
    runWorkflow({
      workflowId: workflowId || '',
      backendId,
      clientId: sessionStorage.getItem('LCLink') || undefined,
      partialExecutionTargets: executionIds,
      suppress_preview_output: localStorage.getItem('suppress_preview_output') === 'true',
    });
  };

  const convertToBizyAir = async (isBizyAir: boolean = true) => {
    postMessage('convertNodeFormat', { from: 'convertButton', isBizyAir });
  };

  const handleIframeDomLoad = () => {
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }
    if (handshakeTimeoutRef.current) {
      clearTimeout(handshakeTimeoutRef.current);
    }
    handshakeTimeoutRef.current = setTimeout(() => {
      if (!iframeReady.current) {
        setIframeError(true);
        setIframeLoadedOver(true);
      }
    }, HANDSHAKE_TIMEOUT_MS);
  };

  // iframe加载完成时的处理函数
  const handleIframeLoad = async () => {
    if (!iframeLoaded.current) {
      iframeLoaded.current = true;

      if (searchParams) {
        const loadParam = searchParams.get('load');
        const idParam = searchParams.get('id');

        postMessage('clearCanvas', {});
        // 检查是否需要加载本地工作流
        if (loadParam && idParam) {
          try {
            const res = await clientFetch(`/x/v1/comfy/draft/${idParam}/detail`);
            sessionStorage.setItem('workflowHash', res.data.checksum);
            setWorkflowJsonName(res.data.name);

            const contentUrl = res.data.content_url;
            if (contentUrl) {
              if (iframeReady.current) {
                loadWorkflowFromUrl(contentUrl);
              } else {
                await postMessageSafely('clearCanvas', {}, true);
                setPendingWorkflowUrl(contentUrl);
              }
            } else {
              toast({
                title: '工作流加载失败',
                description: '请稍后再试',
                className: 'bg-red-500/60 text-white border-red-600',
                duration: 3000,
              });
              postMessage('clearCanvas', {});
            }
          } catch (error) {
            console.error('[handleIframeLoad] 处理工作流时发生错误:', error);
            if (
              error instanceof Error &&
              (error.message.includes('30037') || error.message.includes('画布不存在'))
            ) {
              router.push('/not-found?from=comfy');
              return;
            }

            postMessage('clearCanvas', {});
          }
          // 工作流处理完成后会触发 loadWorkflow 消息,在那里设置 iframeLoadedOver
          return;
        }
      }
    }
  };

  // 处理 ExportDialog 的打开/关闭
  const handleOpenExportDialog = () => {
    setShowExportDialog(true);
  };

  const handleCloseExportDialog = () => {
    setShowExportDialog(false);
  };

  // 添加消息监听，处理打开 ExportDialog 的消息
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'openExportDialog') {
        handleOpenExportDialog();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  // 校验 + 回填画布，返回是否通过
  const doPublishValidation = async (mode: 'publish' | 'update' = 'publish'): Promise<boolean> => {
    if (!workflowId) return false;
    const result = await validateAndConfirmPublish(workflowId, toast, mode);
    if (result.action !== 'publish') return false;

    if (result.contentUrl) {
      // 等待 loadWorkflow 完成，避免后续 toggleExportMode 在 graph 未就绪时读到旧数据
      await loadWorkflowFromUrlAsync(result.contentUrl);
    }
    return true;
  };

  // 发布按钮 → 直接打开选择弹窗
  const handlePublishBtnClick = () => {
    isLoginPermit(() => {
      setShowPublishChoiceDialog(true);
      setIsFrozen(true);
    });
  };
  // 更新按钮（编辑已发布的 AI 应用）→ 先校验再打开
  const handleUpdateBtnClick = () => {
    isLoginPermit(async () => {
      const ok = await doPublishValidation('update');
      if (ok) {
        setShowExportDialog(true);
      }
    });
  };

  // 用户选择发布工作流 → 直接打开表单，校验在提交时做
  const handlePublishWorkflowSelect = async () => {
    setShowPublishChoiceDialog(false);
    const res = await clientFetch(`/x/v1/comfy/draft/${workflowId}/detail`);
    setPublishWorkflowDetail(res.data);
    setShowPublishWorkflowDialog(true);
  };
  // 用户选择发布AI应用 → 先校验再打开
  const handlePublishAIAppSelect = async () => {
    setShowPublishChoiceDialog(false);
    const ok = await doPublishValidation('publish');
    if (ok) {
      setShowExportDialog(true);
    } else {
      setIsFrozen(false);
    }
  };
  // 关闭选择弹窗时解冻
  const handleClosePublishChoiceDialog = () => {
    setShowPublishChoiceDialog(false);
    setIsFrozen(false);
  };
  // 关闭发布工作流弹窗时解冻
  const handleClosePublishWorkflowDialog = () => {
    setShowPublishWorkflowDialog(false);
    setIsFrozen(false);
  };
  // 发布工作流成功后解冻
  const handlePublishWorkflowSuccess = () => {
    setIsFrozen(false);
    setShowPublishWorkflowDialog(false);
    refreshPublishWorkflowDetail();
  };
  // 运行后刷新detail
  const refreshPublishWorkflowDetail = async () => {
    const res = await clientFetch(`/x/v1/comfy/draft/${workflowId}/detail`);
    setPublishWorkflowDetail(res.data);
  };

  return (
    <div className="w-full h-screen flex flex-col overflow-hidden">
      {!iframeLoadedOver && (
        <div className="w-screen h-screen flex justify-center items-center fixed top-0 left-0 z-[49] bg-black">
          <LoaderCircle className="w-20 h-20 animate-spin stroke-white/40 stroke-1" />
        </div>
      )}
      <ComfyUIHeader
        workflowId={workflowId}
        isEditAppMode={isEditAppMode}
        isEditWorkflowMode={isEditWorkflowMode}
        isExportMode={isExportMode}
        convertToBizyAir={convertToBizyAir}
        callCustomSocket={callCustomSocket}
        handlePublishBtnClick={handlePublishBtnClick}
        handleUpdateBtnClick={handleUpdateBtnClick}
        setShowExportDialog={setShowExportDialog}
        clickCommunity={() => {
          isLoginPermit(() => {
            openDialog('community', {});
          });
        }}
        clickAssistant={clickAssistant}
      />
      <div className="w-full flex-1 flex gap-2 overflow-hidden">
        {/* 发布 AI 应用面板 */}
        {showExportDialog && (
          <div
            className="h-full bg-[#232734] transition-all duration-300"
            style={{ width: '303px' }}
          >
            <ExportDialog
              ref={exportDialogRef}
              isOpen={showExportDialog}
              onClose={handleCloseExportDialog}
              iframeRef={ref as React.RefObject<HTMLIFrameElement>}
              appInfo={appInfo}
              isEditAppMode={isEditAppMode}
            />
          </div>
        )}

        {/* ComfyUI iframe */}
        <div className="h-full flex-1 transition-all duration-300 relative">
          {iframeSrc && !iframeError && (
            <iframe
              ref={ref}
              key={iframeSrc}
              width="100%"
              height="100%"
              src={iframeSrc}
              title="ComfyUI workspace"
              onLoad={handleIframeDomLoad}
              allow="clipboard-read; clipboard-write"
              sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox"
            />
          )}
          {iframeError && <ErrorPage />}
        </div>
        <TaskSidebar
          showRightSidebar={showRightSidebar}
          setShowRightSidebar={setShowRightSidebar}
          type="ONLINE_COMFYUI"
          isExportMode={isExportMode}
          isEditWorkflowMode={isEditWorkflowMode}
          onToggleClick={() => postMessage('getClientId', {})}
          ref={taskSidebarRef}
        />
      </div>

      {/* 仅在 loading 结束后渲染，避免 z-index 覆盖 loading */}
      {iframeLoadedOver && (
        <>
          <PublishChoiceDialog
            isOpen={showPublishChoiceDialog}
            onClose={handleClosePublishChoiceDialog}
            onPublishWorkflow={handlePublishWorkflowSelect}
            onPublishAIApp={handlePublishAIAppSelect}
          />
          <PublishWorkflowDialog
            isOpen={showPublishWorkflowDialog}
            onClose={handleClosePublishWorkflowDialog}
            workflowId={workflowId as string}
            detail={publishWorkflowDetail}
            onRun={async () => {
              await callCustomSocket();
            }}
            onPublishSuccess={handlePublishWorkflowSuccess}
            frozen={isFrozen}
            refreshDetail={refreshPublishWorkflowDetail}
            iframeRef={ref as React.RefObject<HTMLIFrameElement>}
          />
          <PublishWorkflowDialog
            isOpen={showEditWorkflowDialog}
            onClose={() => setShowEditWorkflowDialog(false)}
            modelId={modelId as string}
            isEdit={true}
            detail={publishWorkflowDetail}
            iframeRef={ref as React.RefObject<HTMLIFrameElement>}
          />
          <DialogManager />
          <PricingDialog
            endpoint={pricingEndpoint}
            open={pricingOpen}
            onOpenChange={setPricingOpen}
          />
        </>
      )}
    </div>
  );
}
