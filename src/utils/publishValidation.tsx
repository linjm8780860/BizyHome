import React from 'react';
import { format } from 'date-fns';
import { clientFetch } from './clientFetch';
import { vConfirm } from '@/components/vConfirm';
import { useWorkflowInfoStore } from '@/store/workflowInfoStore';

type ToastFn = (opts: {
  title: string;
  variant?: 'default' | 'destructive' | null;
  className?: string;
  duration?: number;
}) => void;

interface PublishConfirmed {
  action: 'publish';
  runChecksum: string;
  contentUrl: string;
}

interface PublishCancelled {
  action: 'cancel';
}

export type PublishValidationResult = PublishConfirmed | PublishCancelled;

/**
 * 统一发布/更新前校验：
 * 1. run_succeed_at 不存在 → 未运行过，阻断
 * 2. save_at > run_succeed_at → 有修改未运行，阻断
 * 3. save_at <= run_succeed_at → content_url 一定是上次运行结果，弹 vConfirm 确认
 * 4. 确认后 loadWorkflowFromUrl(content_url) 回填画布，存 run_checksum 到 store
 *
 * @param mode 'publish' 首次发布 | 'update' 更新已发布的
 */
export async function validateAndConfirmPublish(
  draftId: string,
  toast: ToastFn,
  mode: 'publish' | 'update' = 'publish'
): Promise<PublishValidationResult> {
  const actionLabel = mode === 'update' ? '更新' : '发布';

  try {
    const res = await clientFetch(`/x/v1/comfy/draft/${draftId}/detail`);
    const { run_succeed_at, run_checksum, save_at, content_url } = res.data || {};

    if (!run_succeed_at) {
      toast({
        title: '您至少运行一次工作流后才能发布。',
        className: 'bg-red-500/60 text-white border-red-600',
        duration: 3000,
      });
      return { action: 'cancel' };
    }

    if (save_at && new Date(save_at) > new Date(run_succeed_at)) {
      toast({
        title: `检测到您在上次运行后修改了工作流，请重新运行后再${actionLabel}。`,
        variant: 'destructive',
        duration: 3000,
      });
      return { action: 'cancel' };
    }

    const formattedDate = run_succeed_at
      ? format(new Date(run_succeed_at), 'yyyy-MM-dd HH:mm:ss')
      : '-';

    const confirmed = await vConfirm(
      <div className="space-y-3 pt-2">
        <div className="text-gray-200">即将{actionLabel}的是最近一次成功运行时的版本</div>
        <div className="text-gray-400 text-sm">
          上次运行成功的时间为：<span className="text-gray-300">{formattedDate}</span>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/20 p-3 rounded-lg text-xs leading-relaxed text-yellow-500/90 italic">
          ⚠️
          注意：运行后部分节点可能自动更新，如果您在运行后又修改了工作流，这些修改将不会包含在本次
          {actionLabel}中。
        </div>
        <div className="text-xs text-gray-200">
          💡 提示：如需{actionLabel}最新修改，请再重新运行一次工作流。
        </div>
      </div>,
      {
        confirmText: `确认${actionLabel}`,
        cancelText: '再检查一下',
      }
    );

    if (!confirmed) {
      return { action: 'cancel' };
    }

    useWorkflowInfoStore.getState().setPublishRunChecksum(run_checksum);

    return { action: 'publish', runChecksum: run_checksum, contentUrl: content_url };
  } catch (e) {
    console.error('发布校验失败:', e);
    toast({
      title: '校验运行状态失败',
      variant: 'destructive',
      duration: 1000,
    });
    return { action: 'cancel' };
  }
}
