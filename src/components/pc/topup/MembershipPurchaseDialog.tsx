'use client';

import React, { useEffect, useState } from 'react';
import { highlightNumbers } from '@/utils/reactUtils';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import QrCodeDisplay from '@/components/common/QrCodeDisplay';

interface MembershipPurchaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  membership: any;
  selectedCoupon?: any;
  preCheckData?: any;
  showQrCode: boolean;
  paymentData: any;
  loading: boolean;
  remainingTime: string;
  expiryTimestamp: number;
  onPurchase: () => Promise<void>;
  onRefreshQrCode: () => Promise<void>;
}

export default function MembershipPurchaseDialog({
  open,
  onOpenChange,
  membership,
  selectedCoupon,
  preCheckData,
  showQrCode,
  paymentData,
  loading,
  remainingTime,
  expiryTimestamp,
  onPurchase,
  onRefreshQrCode,
}: MembershipPurchaseDialogProps) {
  // 动作标签
  const actionLabel =
    preCheckData?.next_action === 'renewal'
      ? '续费'
      : preCheckData?.next_action === 'unsubscribe'
        ? '变更套餐'
        : '购买';

  // 到期时间文案
  const formatDateDot = (d: Date | string) => {
    const date = typeof d === 'string' ? new Date(d) : d;
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  };

  const getExpiryText = () => {
    if (preCheckData?.subscription_expired_at) {
      return formatDateDot(preCheckData.subscription_expired_at);
    }
    const now = new Date();
    if (membership.period_unit === 'month') {
      const d = new Date(now);
      d.setMonth(d.getMonth() + (membership.period_amount || 0));
      return formatDateDot(d);
    }
    if (membership.period_unit === 'day') {
      const d = new Date(now);
      d.setDate(d.getDate() + (membership.period_amount || 0));
      return formatDateDot(d);
    }
    return formatDateDot(now);
  };

  // 根据 next_action 确定按钮文字
  const getButtonText = () => {
    if (loading) return '处理中...';
    if (preCheckData?.next_action === 'renewal') return '立即续费';
    if (preCheckData?.next_action === 'unsubscribe') {
      if (preCheckData?.not_refundable) return '每30天只能更换一次套餐';
      if (tempDisabled && countdown > 0) return `确认 (${countdown}s)`;
      return '确认';
    }
    return '立即购买';
  };

  const [tempDisabled, setTempDisabled] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!open) {
      setTempDisabled(false);
      setCountdown(0);
      return;
    }
    if (preCheckData?.next_action === 'unsubscribe') {
      if (preCheckData?.not_refundable) {
        setTempDisabled(false);
        setCountdown(0);
      } else {
        setTempDisabled(true);
        setCountdown(5);
        const timer = setInterval(() => {
          setCountdown(prev => {
            if (prev <= 1) {
              clearInterval(timer);
              setTempDisabled(false);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        return () => clearInterval(timer);
      }
    } else {
      setTempDisabled(false);
      setCountdown(0);
    }
  }, [open, preCheckData]);

  const isDisabled = loading || tempDisabled || !!preCheckData?.not_refundable;

  if (!membership) return null;

  const finalPrice = selectedCoupon
    ? selectedCoupon.discounted_price / 100
    : membership.price / 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`bg-slate-900 border-slate-700 ${
          showQrCode ? 'sm:max-w-[900px]' : 'sm:max-w-[500px]'
        }`}
      >
        <DialogTitle className="text-xl font-bold text-white">
          {preCheckData?.next_action === 'unsubscribe'
            ? actionLabel
            : `${actionLabel}${membership.name}`}
        </DialogTitle>
        <div className="text-xs text-slate-400 px-6 ">
          付款后立即生效，有效期至 {getExpiryText()}
        </div>
        <div className={`flex ${showQrCode ? 'gap-8' : 'flex-col'} px-6 pb-6 pt-1`}>
          {/* 左侧：产品信息 */}
          <div className={`${showQrCode ? 'w-1/2' : 'w-full'} flex flex-col`}>
            {/* <div className="mb-1"> */}
            <div className="text-sm text-gray-400 ">实付金额</div>
            {/* </div> */}

            <div className="mb-3">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="font-bold" style={{ color: '#d48806', fontSize: '40px' }}>
                  ¥&nbsp;{finalPrice.toFixed(2)}
                </span>
                {(selectedCoupon || membership.original_price !== membership.price) && (
                  <span className="text-gray-400 text-lg line-through">
                    ¥&nbsp;
                    {selectedCoupon
                      ? (membership.price / 100).toFixed(2)
                      : (membership.original_price / 100).toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            {preCheckData?.next_action === 'unsubscribe' ? (
              <div className="text-sm text-gray-300 mb-6">
                变更套餐需要先退订当前套餐，原套餐剩余价值将按以下规则进行回退：
                <div className="mt-2">
                  （1）会员剩余时长小于1个月，按剩余会员天数折算（不含当天）。
                </div>
                <div className="mt-1">
                  （2）会员剩余时长大于1个月，按完整月+不足一个月的天数折算（不含当天）。
                </div>
                <div className="mt-2">
                  {highlightNumbers(
                    `此操作将返还您当前套餐剩余价值 ${String(preCheckData?.refund_price ?? 0)} 元，此操作不可逆。`
                  )}
                </div>
                <div className="mt-2">退订后，您可以继续购买其他套餐</div>
                <div className="mt-2 text-red-500">注意：每30天仅可变更一次套餐</div>
              </div>
            ) : (
              <div className="text-sm text-gray-300 mb-6">每日登录可领取金币（有效期31天）</div>
            )}

            {showQrCode ? (
              <div className="text-sm text-gray-400 mt-auto pt-4">
                请注意，会员为平台虚拟服务，不支持转赠、提现或兑换现金。会员有效期以所购周期为准，建议及时使用。
              </div>
            ) : (
              <div className="text-sm text-gray-400 mb-6">
                请注意，会员为平台虚拟服务，不支持转赠、提现或兑换现金。会员有效期以所购周期为准，建议及时使用。
              </div>
            )}

            {!showQrCode && (
              <button
                className={`w-full py-3 px-4 font-medium rounded-[20px] transition-colors ${
                  isDisabled
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60 hover:bg-slate-700'
                    : 'bg-violet-600 text-white hover:bg-violet-700'
                }`}
                onClick={onPurchase}
                disabled={isDisabled}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    处理中...
                  </span>
                ) : (
                  getButtonText()
                )}
              </button>
            )}
          </div>

          {/* 右侧：二维码（支付时显示） */}
          {showQrCode && (
            <div className="w-1/2 flex flex-col items-center justify-center">
              <h3 className="text-lg font-bold text-white mb-4">微信支付</h3>
              {paymentData?.codeUrl && (
                <QrCodeDisplay codeUrl={paymentData.codeUrl} loading={loading} size={240} />
              )}
              <p className="text-sm text-center text-gray-400 mt-4">
                请使用微信扫一扫，扫描二维码完成支付
              </p>
              <p className="text-sm text-center text-slate-400 mt-2">
                二维码有效期: {remainingTime}
              </p>

              {expiryTimestamp <= 0 && (
                <div className="mt-4">
                  <button
                    onClick={onRefreshQrCode}
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-colors"
                    disabled={loading}
                  >
                    {loading ? '刷新中...' : '刷新二维码'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
