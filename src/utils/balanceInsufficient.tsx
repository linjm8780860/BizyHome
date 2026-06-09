import React from 'react';
import { vConfirm } from '@/components/vConfirm';

/** PC 端金币（BZ 币）充值页，与用户中心「充值」入口一致 */
export const BALANCE_TOPUP_PATH = '/pc/user/topup?tab=coins';

const BALANCE_MARKERS = ['余额不足', '"code":20049'];

export function isBalanceInsufficientErrorText(text?: string | null): boolean {
  if (!text || typeof text !== 'string') return false;
  return BALANCE_MARKERS.some(m => text.includes(m));
}

export function isBalanceInsufficientPayload(payload: {
  balance_not_enough?: boolean;
  balanceNotEnough?: boolean;
  message?: string;
  exception_message?: string;
  error_message?: string;
}): boolean {
  if (payload.balance_not_enough === true || payload.balanceNotEnough === true) return true;
  const combined = [payload.message, payload.exception_message, payload.error_message]
    .filter(Boolean)
    .join('\n');
  return isBalanceInsufficientErrorText(combined);
}

let balancePromptInFlight = false;

/**
 * 由任务列表驱动：当某次轮询里任务从非失败变为失败且 error判定为余额不足时，由 TaskList 调用。
 * 同一轮 tasksList 更新内若多个任务同时失败，TaskList 只调用本函数一次，故只会弹一个窗。
 * 此处仅用 inFlight 避免极端情况下两次 vConfirm 叠在一起。
 */
export async function promptBalanceInsufficientTopup(): Promise<void> {
  if (balancePromptInFlight) {
    return;
  }
  balancePromptInFlight = true;
  try {
    const message = (
      <div className="space-y-2 text-left">
        <p>当前 BZ 币（金币）余额不足，本次运行无法继续。</p>
        <p className="text-sm text-gray-300">充值完成后返回即可重新运行；暂不充值请选择取消。</p>
      </div>
    );

    const ok = await vConfirm(message, {
      confirmText: '去充值',
      cancelText: '取消',
    });
    if (ok) {
      window.location.href = BALANCE_TOPUP_PATH;
    }
  } finally {
    balancePromptInFlight = false;
  }
}
