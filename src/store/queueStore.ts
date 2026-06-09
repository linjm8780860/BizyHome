import { create } from 'zustand';
import { clientFetch } from '@/utils/clientFetch';
// import { vConfirm } from '@/components/vConfirm';
import { vConfirmThird } from '@/components/vConfirmThree';
import { vAlert } from '@/components/vAlert';

export interface QueueSelection {
  queueType: 'share' | 'on_demand';
  queueId?: string | number;
  autoMode: boolean;
}

interface QueueFetchOptions {
  silent?: boolean;
}

interface QueueStore {
  selections: Record<string, QueueSelection>; // key为type类型
  queueData: Record<string, any>; // 缓存队列数据
  pendingSwitchTask: { type: string; newSelection: QueueSelection } | null; // 待切换任务
  getSelection: (type: string) => QueueSelection;
  // 设置选择状态
  setSelection: (type: string, selection: QueueSelection) => void;
  // 选择共享队列
  selectShareQueue: (type: string) => void;
  // 切换auto模式
  toggleAutoMode: (type: string, autoMode: boolean) => void;
  // 选择专属队列
  selectOnDemandQueue: (type: string, queueId: string | number) => void;
  loadFromStorage: (type: string) => void;
  saveToStorage: (type: string, selection: QueueSelection) => void;
  // 获取 backend_id 值
  getBackendId: (type: string) => number;
  // 验证并获取有效的 backend_id
  getValidBackendId: (type: string, options?: QueueFetchOptions) => Promise<number>;
  // 检查队列是否有效
  validateQueueSelection: (type: string, options?: QueueFetchOptions) => Promise<boolean>;
  // 获取队列数据
  fetchQueueData: (type: string, options?: QueueFetchOptions) => Promise<any>;
  // 获取缓存的队列数据
  getQueueData: (type: string) => any;
  // 初始化队列数据
  initializeQueue: (type: string) => Promise<void>;
  // 执行待切换任务
  executePendingSwitchTask: () => void;
}

const defaultSelection: QueueSelection = {
  queueType: 'share',
  queueId: undefined,
  autoMode: true,
};

// 切换队列确认对话框配置
const SWITCH_QUEUE_CONFIRM_OPTIONS = {
  showThird: true,
  thirdText: '直接切换',
  thirdColor: 'bg-[#6D28D9]/80 hover:bg-[#6D28D9]/60',
  confirmText: '保存并切换',
  cancelText: '取消',
} as const;

const DIRECT_SWITCH_TYPES = new Set(['WEBAPP', 'MCP_OPENAPI']);

const getQueueApiUrl = (type: string) => {
  if (type === 'ONLINE_COMFYUI') {
    return '/w/v1/comfy/draft/backends';
  }
  if (type === 'MCP_OPENAPI') {
    return '/w/v1/webapp/task/openapi/backends';
  }
  return '/w/v1/webapp/backends';
};

const getQueueFetchOptions = (options?: QueueFetchOptions) => ({
  skipShowErrorToast: options?.silent,
  skipServiceDownToast: options?.silent,
});

const confirmQueueSwitch = async (type: string) => {
  if (DIRECT_SWITCH_TYPES.has(type)) {
    return 'third';
  }

  return vConfirmThird('切换实例会重新加载画布，确认继续？', SWITCH_QUEUE_CONFIRM_OPTIONS);
};

// 更新 URL 参数并刷新页面
export const updateUrlAndReload = (selection: QueueSelection) => {
  const url = new URL(window.location.href);
  url.searchParams.set('queueType', selection.queueType);

  if (selection.queueType === 'share') {
    url.searchParams.delete('queueId');
    url.searchParams.delete('autoMode');
  } else if (selection.queueType === 'on_demand') {
    if (selection.autoMode) {
      url.searchParams.set('autoMode', 'true');
      url.searchParams.delete('queueId');
    } else if (selection.queueId) {
      url.searchParams.set('queueId', String(selection.queueId));
      url.searchParams.delete('autoMode');
    }
  }

  // window.location.href = url.toString();
  history.replaceState(null, '', url.toString());
};

// 处理切换逻辑（直接切换或保存后切换）
const handleSwitch = async (
  type: string,
  newSelection: QueueSelection,
  shouldSave: boolean,
  get: any,
  set: any
) => {
  if (shouldSave) {
    // 直接切换
    get().setSelection(type, newSelection);
    updateUrlAndReload(newSelection);
  } else {
    // 保存并切换：先保存待切换任务，然后发送保存消息
    set({ pendingSwitchTask: { type, newSelection } });
    const { useTaskStore } = await import('@/store/taskStore');
    const { postMessage } = useTaskStore.getState();
    const url = new URL(window.location.href);
    const workflowId = url.searchParams.get('id');
    postMessage('saveAndSwitch', { workflowId: workflowId || '' });
  }
};

export const useQueueStore = create<QueueStore>((set, get) => ({
  selections: {},
  queueData: {},
  pendingSwitchTask: null,
  // 添加初始化标记，防止重复弹窗
  _initialized: {} as Record<string, boolean>,
  // URL 参数是否已加载的标记
  _urlParamsLoaded: false as boolean,

  getSelection: (type: string) => {
    const { selections } = get();
    const cached = selections[type];
    if (cached) return cached;

    // 尝试从 localStorage 恢复
    if (typeof window !== 'undefined') {
      const storageKey = `queue_selection_${type}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as QueueSelection;
        // 使用setTimeout避免在渲染过程中更新状态
        setTimeout(() => {
          set(state => ({
            selections: {
              ...state.selections,
              [type]: parsed,
            },
          }));
        }, 0);
        return parsed;
      }
    }
    return defaultSelection;
  },

  setSelection: (type: string, selection: QueueSelection) => {
    set(state => ({
      selections: {
        ...state.selections,
        [type]: selection,
      },
    }));
    get().saveToStorage(type, selection);
  },

  selectShareQueue: async (type: string) => {
    const currentSelection = get().getSelection(type);
    if (currentSelection.queueType === 'share') {
      return;
    }

    const res = await confirmQueueSwitch(type);

    if (res == 'confirm' || res == 'third') {
      const newSelection: QueueSelection = {
        queueType: 'share',
        queueId: undefined,
        autoMode: currentSelection.autoMode,
      };
      await handleSwitch(type, newSelection, res === 'third', get, set);
    }
  },

  toggleAutoMode: async (type: string, autoMode: boolean) => {
    const currentSelection = get().getSelection(type);

    // 如果 autoMode=false，说明用户关闭了 Auto 开关，应该切换到共享队列
    if (!autoMode && currentSelection.queueType === 'on_demand' && currentSelection.autoMode) {
      await get().selectShareQueue(type);
      return;
    }

    // 如果已经在目标状态，不做任何操作
    if (currentSelection.queueType === 'on_demand' && currentSelection.autoMode === autoMode) {
      return;
    }

    const res = await confirmQueueSwitch(type);

    if (res == 'confirm' || res == 'third') {
      const newSelection: QueueSelection = {
        queueType: 'on_demand',
        queueId: autoMode ? 0 : currentSelection.queueId,
        autoMode,
      };
      await handleSwitch(type, newSelection, res === 'third', get, set);
    }
  },

  selectOnDemandQueue: async (type: string, queueId: string | number) => {
    const currentSelection = get().getSelection(type);
    if (
      currentSelection.queueType === 'on_demand' &&
      !currentSelection.autoMode &&
      currentSelection.queueId === queueId
    ) {
      return;
    }

    const res = await confirmQueueSwitch(type);

    if (res == 'confirm' || res == 'third') {
      const newSelection: QueueSelection = {
        queueType: 'on_demand',
        queueId,
        autoMode: false,
      };
      await handleSwitch(type, newSelection, res === 'third', get, set);
    }
  },

  loadFromStorage: (type: string) => {
    const storageKey = `queue_selection_${type}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved) as QueueSelection;
      // 使用setTimeout避免在渲染过程中更新状态
      setTimeout(() => {
        set(state => ({
          selections: {
            ...state.selections,
            [type]: parsed,
          },
        }));
      }, 0);
    }
  },

  saveToStorage: (type: string, selection: QueueSelection) => {
    const storageKey = `queue_selection_${type}`;
    localStorage.setItem(storageKey, JSON.stringify(selection));
  },

  getBackendId: (type: string) => {
    const selection = get().getSelection(type);
    if (selection.queueType === 'share') return 0;
    if (selection.queueType === 'on_demand') {
      if (selection.autoMode) return -1;
      return Number(selection.queueId) || -1;
    }
    return 0;
  },
  // 验证队列选择是否有效
  validateQueueSelection: async (type: string, options?: QueueFetchOptions) => {
    const selection = get().getSelection(type);

    // 如果是共享队列，总是有效的
    if (selection.queueType === 'share') return true;

    // 如果是专属队列，需要验证队列列表
    if (selection.queueType === 'on_demand') {
      try {
        const response = await clientFetch(getQueueApiUrl(type), getQueueFetchOptions(options));
        const data = response?.data || response;

        const onDemandQueues = data?.on_demand || [];

        // 如果是自动模式，检查是否有专属队列可用
        if (selection.autoMode) {
          return onDemandQueues.length > 0;
        }

        // 如果不是自动模式，检查选择的队列ID是否仍然存在
        if (selection.queueId) {
          const queueExists = onDemandQueues.some((queue: any) => queue.id === selection.queueId);
          return queueExists;
        }
      } catch (error) {
        console.error('验证队列选择失败:', error);
        return false;
      }
    }

    return false;
  },

  // 获取有效的backend_id，如果当前选择无效则重置为共享队列
  getValidBackendId: async (type: string, options?: QueueFetchOptions) => {
    const isValid = await get().validateQueueSelection(type, options);

    if (!isValid) {
      // 如果选择无效，重置为共享队列
      get().selectShareQueue(type);
      return 0;
    }

    return get().getBackendId(type);
  },

  // 获取队列数据
  fetchQueueData: async (type: string, options?: QueueFetchOptions) => {
    const res: any = await clientFetch(getQueueApiUrl(type), getQueueFetchOptions(options));
    const payload = (res && res.data) || res;

    // 缓存队列数据
    set(state => ({
      queueData: {
        ...state.queueData,
        [type]: payload,
      },
    }));

    return payload;
  },

  // 获取缓存的队列数据
  getQueueData: (type: string) => {
    const { queueData } = get();
    return queueData[type] || null;
  },

  // 初始化队列数据
  initializeQueue: async (type: string) => {
    // 防止重复初始化和弹窗
    const state = get() as any;
    if (state._initialized[type]) {
      return;
    }

    // 标记为已初始化
    (get() as any)._initialized[type] = true;

    // 先获取队列数据（在验证之前需要知道有哪些可用队列）
    await get().fetchQueueData(type);
    const queueData = get().getQueueData(type);

    // 检查是否有 URL 参数
    let finalSelection: QueueSelection | null = null;

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const queueType = urlParams.get('queueType');
      const queueId = urlParams.get('queueId');
      const autoMode = urlParams.get('autoMode');

      console.log('初始化队列，URL 参数：', {
        queueType,
        queueId,
        autoMode,
      });

      // 如果有 URL 参数，验证并决定最终使用什么
      if (queueType === 'share') {
        finalSelection = {
          queueType: 'share',
          queueId: undefined,
          autoMode: true,
        };
      } else if (queueType === 'on_demand') {
        if (autoMode === 'true') {
          // 自动模式：检查是否有可用的专属实例
          const onDemandList = queueData?.on_demand || [];
          if (onDemandList.length > 0) {
            finalSelection = {
              queueType: 'on_demand',
              queueId: 0,
              autoMode: true,
            };
          } else {
            // 没有专属实例，提示并切换到共享队列
            await vAlert('当前没有可用的专属实例，将为您切换到共享队列');
            finalSelection = {
              queueType: 'share',
              queueId: undefined,
              autoMode: true,
            };
          }
        } else if (queueId) {
          // 手动选择专属实例：验证 queueId 是否存在
          const numQueueId = Number(queueId);
          const onDemandList = queueData?.on_demand || [];
          const queueExists = onDemandList.some((queue: any) => queue.id === numQueueId);

          if (queueExists) {
            // queueId 有效
            finalSelection = {
              queueType: 'on_demand',
              queueId: numQueueId,
              autoMode: false,
            };
          } else {
            // queueId 无效，提示并切换到共享队列
            await vAlert('您上次使用的专属实例已过期，将为您切换到共享队列');
            finalSelection = {
              queueType: 'share',
              queueId: undefined,
              autoMode: true,
            };
          }
        }
      }
    }

    // 如果没有 URL 参数，从 localStorage 读取并验证
    if (!finalSelection) {
      const storageKey = `queue_selection_${type}`;
      const saved = typeof window !== 'undefined' ? localStorage.getItem(storageKey) : null;

      if (saved) {
        const parsed = JSON.parse(saved) as QueueSelection;

        // 验证 localStorage 中的选择是否仍然有效
        if (parsed.queueType === 'on_demand' && !parsed.autoMode && parsed.queueId) {
          const onDemandList = queueData?.on_demand || [];
          const queueExists = onDemandList.some((queue: any) => queue.id === parsed.queueId);

          if (queueExists) {
            finalSelection = parsed;
          } else {
            // localStorage 中的 queueId 已过期
            await vAlert('您上次使用的专属实例已过期，将为您切换到共享队列');
            finalSelection = {
              queueType: 'share',
              queueId: undefined,
              autoMode: true,
            };
          }
        } else {
          // 共享队列或自动模式，直接使用
          finalSelection = parsed;
        }
      }
    }

    // 如果还是没有有效选择，使用默认值
    if (!finalSelection) {
      finalSelection = defaultSelection;
    }

    // 设置到 store（只设置一次经过验证的数据）
    set(state => ({
      selections: {
        ...state.selections,
        [type]: finalSelection,
      },
    }));

    // 保存到 localStorage
    get().saveToStorage(type, finalSelection);

    // 如果是从 URL 参数来的且验证失败（切换到了共享队列），需要更新 URL
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const hasUrlParams = urlParams.has('queueType');

      if (hasUrlParams && finalSelection.queueType === 'share') {
        // 检查 URL 参数是否和最终选择不一致
        const urlQueueType = urlParams.get('queueType');
        if (urlQueueType !== 'share') {
          // URL 参数验证失败，需要更新 URL
          const url = new URL(window.location.href);
          url.searchParams.set('queueType', 'share');
          url.searchParams.delete('queueId');
          url.searchParams.delete('autoMode');
          // window.location.href = url.toString();
          history.replaceState(null, '', url.toString());
        }
      }
    }
  },

  // 执行待切换任务
  executePendingSwitchTask: () => {
    const { pendingSwitchTask } = get();
    if (pendingSwitchTask) {
      const { type, newSelection } = pendingSwitchTask;
      get().setSelection(type, newSelection);
      updateUrlAndReload(newSelection);
      set({ pendingSwitchTask: null });
    }
  },
}));
