'use client';

import { vConfirm } from '@/components/vConfirm';

/** 未勾选认证协议时弹窗确认，确认后由 onAgree 勾选（与充值页协议交互一致） */
export async function confirmAuthAgreementIfUnchecked(
  agreed: boolean,
  onAgree: () => void
): Promise<boolean> {
  if (agreed) return true;
  const confirmed = await vConfirm('认证前需要阅读并同意认证协议，是否同意？', {
    confirmText: '确定',
    cancelText: '取消',
  });
  if (confirmed) {
    onAgree();
    return true;
  }
  return false;
}
