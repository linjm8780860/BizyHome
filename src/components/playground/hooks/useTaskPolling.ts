import { useEffect, useRef } from 'react';
import { usePlaygroundHistoryStore } from '../store/usePlaygroundHistoryStore';
import { playgroundService } from '@/services/playgroundService';
import { precomputeAutoRatios } from '../utils/mediaInfo';

const POLLING_INTERVAL_MS = 3000;
const MAX_POLLING_FAILURES = 5;

export const useTaskPolling = () => {
  const { pollingTaskIds, updateTask, removePollingId } = usePlaygroundHistoryStore();
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const activeIdsRef = useRef<(number | string)[]>([]);
  const failureCountsRef = useRef<Map<number | string, number>>(new Map());

  // 保持 activeIdsRef 始终是最新的，避免闭包陷阱
  activeIdsRef.current = Array.from(pollingTaskIds);

  useEffect(() => {
    const activeIds = activeIdsRef.current;

    // 如果没有处于排队或生成的任务，直接退出并清除定时器
    if (activeIds.length === 0) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      failureCountsRef.current.clear();
      return;
    }

    // 清理已不在轮询列表中的任务的失败计数
    const currentFailureCounts = failureCountsRef.current;
    for (const taskId of currentFailureCounts.keys()) {
      if (!activeIds.includes(taskId)) {
        currentFailureCounts.delete(taskId);
      }
    }

    // 如果已有定时器，先清理再重启（保证 interval 严格）
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }

    const fetchStatuses = async () => {
      // 每次执行时读取最新的 activeIds，避免闭包陷阱
      const currentActiveIds = activeIdsRef.current;
      if (currentActiveIds.length === 0) return;

      const promises = currentActiveIds.map(async taskId => {
        try {
          const detail = await playgroundService.getTaskStatus(taskId);

          // 成功后重置失败计数
          failureCountsRef.current.delete(taskId);

          // 如果任务刚变成 Success，提前计算 auto 比例的输出尺寸，
          // 确保组件渲染时可直接同步读取，消除 "先 1:1 再跳变" 的布局跳跃
          if (detail.status === 'Success' && detail.outputs?.length) {
            await precomputeAutoRatios([detail], usePlaygroundHistoryStore.getState().ratioCache);
          }

          // 原地更新大列表里的状态
          updateTask(taskId, oldTask => ({
            ...oldTask,
            ...detail,
          }));

          // 判断是否进入终态，是则从轮询队列里剔除
          if (
            detail.status === 'Success' ||
            detail.status === 'Failed' ||
            detail.status === 'Canceled'
          ) {
            removePollingId(taskId);
          }
        } catch (error) {
          console.error(`Polling failed for task ${taskId}:`, error);

          // 失败次数累计，超过阈值则移出轮询队列，避免无限轮询死掉的任务
          const currentFailures = (failureCountsRef.current.get(taskId) || 0) + 1;
          failureCountsRef.current.set(taskId, currentFailures);

          if (currentFailures >= MAX_POLLING_FAILURES) {
            console.warn(
              `Task ${taskId} polling failed ${MAX_POLLING_FAILURES} times, removing from polling queue`
            );
            removePollingId(taskId);
            failureCountsRef.current.delete(taskId);
          }
        }
      });

      await Promise.allSettled(promises);
    };

    // 立即执行一次，然后再每隔固定间隔轮询
    fetchStatuses();

    pollingRef.current = setInterval(() => {
      fetchStatuses();
    }, POLLING_INTERVAL_MS);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [pollingTaskIds, updateTask, removePollingId]);
};
