import { create } from 'zustand';
// import { clientFetch } from '@/utils/clientFetch';
import { userspaceApi } from '@/services/userspaceService';
import type { UserSpaceDetail, TaskOutput, TaskOutputsParams, FollowItem } from '@/types/userspace';

interface UserspaceState {
  // 用户空间详情
  spaceDetail: UserSpaceDetail | null;
  isLoadingDetail: boolean;

  // 任务输出列表
  taskOutputs: TaskOutput[];
  taskOutputsTotal: number;
  taskOutputsLoading: boolean;
  taskOutputsPage: number;
  taskOutputsHasMore: boolean;

  // 关注/粉丝列表
  followingList: FollowItem[];
  followersList: FollowItem[];

  // Actions
  fetchSpaceDetail: (userId: string, silent?: boolean) => Promise<UserSpaceDetail | null>;
  updateBanner: (userId: string, bannerUrl: string) => Promise<boolean>;
  toggleFollow: (userId: string) => Promise<boolean>;
  fetchTaskOutputs: (userId: string, params: TaskOutputsParams, append?: boolean) => Promise<void>;
  fetchFollowing: (
    userId: string,
    followAt?: number,
    current?: number,
    pageSize?: number
  ) => Promise<FollowItem[]>;
  fetchFollowers: (
    userId: string,
    followAt?: number,
    current?: number,
    pageSize?: number
  ) => Promise<FollowItem[]>;
  refreshTaskOutputsByTaskId: (userId: string, taskId: number) => Promise<void>;
  updateTaskOutputsPublished: (outputIds: number[]) => void;
  clearSpaceData: () => void;
}

export const useUserspaceStore = create<UserspaceState>((set, get) => ({
  spaceDetail: null,
  isLoadingDetail: false,
  taskOutputs: [],
  taskOutputsTotal: 0,
  taskOutputsLoading: false,
  taskOutputsPage: 1,
  taskOutputsHasMore: true,
  followingList: [],
  followersList: [],

  fetchSpaceDetail: async (userId: string, silent = false) => {
    if (!silent) {
      set({ isLoadingDetail: true });
    }

    try {
      const response = await userspaceApi.getSpaceDetail(userId);

      if ((response.success || response.code === 20000) && response.data) {
        const detail: UserSpaceDetail = response.data;
        set({ spaceDetail: detail, isLoadingDetail: false });
        return detail;
      }
    } catch (error) {
      console.error('Fetch space detail failed:', error);
    } finally {
      if (!silent) {
        set({ isLoadingDetail: false });
      }
    }
    return null;
  },

  updateBanner: async (userId: string, bannerUrl: string) => {
    const response = await userspaceApi.updateBanner(userId, bannerUrl);

    if (response.success || response.code === 20000) {
      // 更新本地状态
      const { spaceDetail } = get();
      if (spaceDetail) {
        // 使用接口返回的 banner_url
        const newBannerUrl = response.data?.banner_url || bannerUrl;
        set({
          spaceDetail: {
            ...spaceDetail,
            metadata: {
              ...spaceDetail.metadata,
              space_banner: newBannerUrl,
            },
          },
        });
      }
      return true;
    }
    return false;
  },

  toggleFollow: async (userId: string) => {
    const response = await userspaceApi.toggleFollow(userId);

    if ((response.success || response.code === 20000) && response.data) {
      // 更新本地关注状态
      const { spaceDetail } = get();
      if (spaceDetail) {
        const responseData = response.data;
        // 如果返回的数据 ID 匹配当前空间详情 ID (说明在“我的空间”主页操作)
        if (responseData.metadata?.id === spaceDetail.metadata.id) {
          set({
            spaceDetail: {
              ...spaceDetail,
              counter: {
                ...spaceDetail.counter,
                ...responseData.counter,
              },
            },
          });
        }
      }
      return true;
    }
    return false;
  },

  fetchTaskOutputs: async (userId: string, params: TaskOutputsParams, append = false) => {
    set({ taskOutputsLoading: true });

    const response = await userspaceApi.getTaskOutputs(userId, params);

    if ((response.success || response.code === 20000) && response.data) {
      const outputs = response.data.outputs || [];
      const total = response.data.total || 0;
      const pageSize = params.page_size || 20;

      if (append) {
        set(state => {
          // 深度更新：如果 ID 已存在，更新其内容；如果 ID 不存在，则追加
          const updatedOutputs = state.taskOutputs.map(oldItem => {
            const newItem = outputs.find((o: TaskOutput) => o.id === oldItem.id);
            return newItem ? { ...oldItem, ...newItem } : oldItem;
          });

          const reallyNewOutputs = outputs.filter(
            (newItem: TaskOutput) =>
              !state.taskOutputs.some((old: TaskOutput) => old.id === newItem.id)
          );

          return {
            taskOutputs: [...updatedOutputs, ...reallyNewOutputs],
            taskOutputsTotal: total,
            taskOutputsLoading: false,
            taskOutputsPage: params.current || 1,
            taskOutputsHasMore: outputs.length >= pageSize,
          };
        });
      } else {
        set({
          taskOutputs: outputs,
          taskOutputsTotal: total,
          taskOutputsLoading: false,
          taskOutputsPage: params.current || 1,
          taskOutputsHasMore: outputs.length >= pageSize,
        });
      }
    } else {
      set({ taskOutputsLoading: false, taskOutputsHasMore: false });
    }
  },

  fetchFollowing: async (userId: string, followAt?: number, current?: number, pageSize = 20) => {
    const params: any = { page_size: pageSize };
    if (followAt) {
      params.follow_at = followAt;
    }
    if (current) {
      params.current = current;
    }

    const response = await userspaceApi.getFollowing(userId, params);

    if ((response.success || response.code === 20000) && response.data?.list) {
      const list = response.data.list;
      if (followAt) {
        set(state => ({
          followingList: [...state.followingList, ...list],
        }));
      } else {
        set({ followingList: list });
      }
      return list;
    }
    return [];
  },

  fetchFollowers: async (userId: string, followAt?: number, current?: number, pageSize = 20) => {
    const params: any = { page_size: pageSize };
    if (followAt) {
      params.follow_at = followAt;
    }
    if (current) {
      params.current = current;
    }

    const response = await userspaceApi.getFollowers(userId, params);

    if ((response.success || response.code === 20000) && response.data?.list) {
      const list = response.data.list;
      if (followAt) {
        set(state => ({
          followersList: [...state.followersList, ...list],
        }));
      } else {
        set({ followersList: list });
      }
      return list;
    }
    return [];
  },

  refreshTaskOutputsByTaskId: async (userId: string, taskId: number) => {
    const response = await userspaceApi.getTaskOutputs(userId, {
      task_id: taskId,
      type: ['WEBAPP', 'ONLINE_COMFYUI', 'PLAYGROUND'],
      current: 1,
      page_size: 100,
    });

    if ((response.success || response.code === 20000) && response.data) {
      const outputs = response.data.outputs || [];
      set(state => ({
        taskOutputs: state.taskOutputs.map(oldItem => {
          const newItem = outputs.find((o: TaskOutput) => o.id === oldItem.id);
          // 仅在属性确实变化时创建新引用，虽然 React.memo 主要是浅比较 Props
          // 为了尽量减少重绘，我们只替换匹配项
          return newItem ? { ...oldItem, ...newItem } : oldItem;
        }),
      }));
    }
  },

  updateTaskOutputsPublished: (outputIds: number[]) => {
    set(state => ({
      taskOutputs: state.taskOutputs.map(item =>
        outputIds.includes(item.id)
          ? { ...item, creation_id: 1 } // 设置为 1 表示已发布，隐藏发布按钮
          : item
      ),
    }));
  },

  clearSpaceData: () => {
    set({
      spaceDetail: null,
      isLoadingDetail: false,
      taskOutputs: [],
      taskOutputsTotal: 0,
      taskOutputsPage: 1,
      taskOutputsHasMore: true,
      followingList: [],
      followersList: [],
    });
  },
}));
