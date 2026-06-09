'use client';

import React from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import QrCodeDisplay from '@/components/common/QrCodeDisplay';
import { formatYuanNoFenFromCents } from '@/lib/utils';

interface CoinPurchaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coin: any;
  selectedCoupon?: any;
  showQrCode: boolean;
  paymentData: any;
  loading: boolean;
  remainingTime: string;
  expiryTimestamp: number;
  onPurchase: () => Promise<void>;
  onRefreshQrCode: () => Promise<void>;
}

export default function CoinPurchaseDialog({
  open,
  onOpenChange,
  coin,
  selectedCoupon,
  showQrCode,
  paymentData,
  loading,
  remainingTime,
  expiryTimestamp,
  onPurchase,
  onRefreshQrCode,
}: CoinPurchaseDialogProps) {
  if (!coin) return null;

  const finalCents = selectedCoupon ? selectedCoupon.discounted_price : coin.price;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`bg-slate-900 border-slate-700 ${
          showQrCode ? 'sm:max-w-[900px]' : 'sm:max-w-[500px]'
        }`}
      >
        <DialogTitle className="text-xl font-bold text-white">
          充值金额 ¥&nbsp;{formatYuanNoFenFromCents(finalCents)}
        </DialogTitle>
        <div className={`flex ${showQrCode ? 'gap-8' : 'flex-col'} p-6`}>
          {/* 左侧：产品信息 */}
          <div className={`${showQrCode ? 'w-1/2' : 'w-full'} flex flex-col`}>
            <div className="mb-4">
              <div className="text-sm text-gray-400 mb-2">购买后立即生效</div>
            </div>

            <div className="mb-6">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="font-bold" style={{ color: '#d48806', fontSize: '40px' }}>
                  ¥&nbsp;{formatYuanNoFenFromCents(finalCents)}
                </span>
                {(selectedCoupon || coin.original_price !== coin.price) && (
                  <span className="text-gray-400 text-lg line-through">
                    ¥&nbsp;
                    {selectedCoupon
                      ? formatYuanNoFenFromCents(coin.price)
                      : formatYuanNoFenFromCents(coin.original_price)}
                  </span>
                )}
              </div>
            </div>

            {showQrCode ? (
              <div className="text-sm text-gray-400 mt-auto pt-4">
                请注意，BZ币是平台专虚拟物资产，不支持转赠、提现或兑换现金。有效期以所购周期为准，建议您及时使用哦~
              </div>
            ) : (
              <div className="text-sm text-gray-400 mb-6">
                请注意，BZ币是平台专虚拟物资产，不支持转赠、提现或兑换现金。有效期以所购周期为准，建议您及时使用哦~
              </div>
            )}

            {!showQrCode && (
              <button
                className="w-full py-3 px-4 font-medium text-white bg-violet-600 hover:bg-violet-700 transition-colors rounded-[20px]"
                onClick={onPurchase}
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    处理中...
                  </span>
                ) : (
                  '立即购买'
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
              {/* <p className="text-sm text-center text-slate-400 mt-2">
                支付即表示，您同意 BizyAir 的 服务协议 和 隐私政策，虚拟产品不支持退款
              </p> */}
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
