import { vConfirm } from '@/components/vConfirm';
import { useUserStore } from '@/store/userStore';
import { BALANCE_TOPUP_PATH } from './balanceInsufficient';

export type ErrorCodeHandler = (data: { code: number; message?: string; data?: any }) => void;

export const errorCodeHandlers: Record<number, ErrorCodeHandler> = {
  30039: ({ message }) => {
    const metadata = useUserStore.getState().metadata;
    if (metadata && metadata.level === 1) {
      vConfirm('您已达到排队任务数量上限，开通会员可解锁更多并行任务数', {
        confirmText: '去开通',
        cancelText: '取消',
      }).then(confirmed => {
        if (confirmed) {
          window.location.href = '/pc/user/topup?tab=membership';
        }
      });
      throw new Error(message || '您已达到排队任务数量上限');
    }
  },
  20049: ({ message }) => {
    vConfirm(message || '抱歉，您的账户余额不足。', {
      confirmText: '去充值',
      cancelText: '取消',
    }).then(confirmed => {
      if (confirmed) {
        window.location.href = BALANCE_TOPUP_PATH;
      }
    });
    throw new Error(message || '余额不足');
  },
};
