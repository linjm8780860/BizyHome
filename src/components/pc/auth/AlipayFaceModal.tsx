'use client';

import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, X, Check, RotateCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import * as authService from '@/services/authService';

const QR_SIZE = 227;
const QR_PADDING = 8;
const QR_OUTER_SIZE = QR_SIZE + QR_PADDING * 2;
const CENTER_LOGO_SRC = '/images/auth/alipay-qr-center.svg';
const CENTER_LOGO_SIZE = 48;

function getQrEcLevel(isOrg: boolean, forceHighEc: boolean): 'L' | 'M' | 'Q' | 'H' {
  if (isOrg) return forceHighEc ? 'H' : 'Q';
  return forceHighEc ? 'M' : 'L';
}

async function generateAuthQrDataUrl(
  value: string,
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H'
): Promise<string> {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, value, {
    width: QR_SIZE,
    margin: 0,
    errorCorrectionLevel,
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });

  const canvas = document.createElement('canvas');
  canvas.width = QR_OUTER_SIZE;
  canvas.height = QR_OUTER_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return qrCanvas.toDataURL('image/png');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, QR_OUTER_SIZE, QR_OUTER_SIZE);
  ctx.drawImage(qrCanvas, QR_PADDING, QR_PADDING, QR_SIZE, QR_SIZE);

  const logoX = QR_PADDING + (QR_SIZE - CENTER_LOGO_SIZE) / 2;
  const logoY = QR_PADDING + (QR_SIZE - CENTER_LOGO_SIZE) / 2;
  const excavatePadding = 4;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(
    logoX - excavatePadding,
    logoY - excavatePadding,
    CENTER_LOGO_SIZE + excavatePadding * 2,
    CENTER_LOGO_SIZE + excavatePadding * 2
  );

  const logo = new Image();
  await new Promise<void>((resolve, reject) => {
    logo.onload = () => resolve();
    logo.onerror = () => reject(new Error('Failed to load QR center logo'));
    logo.src = CENTER_LOGO_SRC;
  });
  ctx.drawImage(logo, logoX, logoY, CENTER_LOGO_SIZE, CENTER_LOGO_SIZE);

  return canvas.toDataURL('image/png');
}

function AuthQrCode({
  codeUrl,
  errorCorrectionLevel,
}: {
  codeUrl: string;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
}) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      setDataUrl('');
      try {
        const qrDataUrl = await generateAuthQrDataUrl(codeUrl, errorCorrectionLevel);
        if (!cancelled) {
          setDataUrl(qrDataUrl);
        }
      } catch (error) {
        console.warn('Failed to generate auth QR code:', error);
      }
    };

    generate();

    return () => {
      cancelled = true;
    };
  }, [codeUrl, errorCorrectionLevel]);

  if (!dataUrl) {
    return (
      <div
        className="auth-qr-shield flex items-center justify-center rounded-lg"
        style={{ width: QR_OUTER_SIZE, height: QR_OUTER_SIZE, backgroundColor: '#FFFFFF' }}
      >
        <Loader2 className="w-6 h-6 animate-spin text-[#6E29F6]" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="人脸识别认证二维码"
      width={QR_OUTER_SIZE}
      height={QR_OUTER_SIZE}
      draggable={false}
      className="auth-qr-image block rounded-lg"
      style={{ width: QR_OUTER_SIZE, height: QR_OUTER_SIZE, backgroundColor: '#FFFFFF' }}
    />
  );
}

interface AlipayFaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  authId: number;
  /** 用于企业认证复用，如果是企业认证，不需要调个人 info 接口检查，检查逻辑由父组件处理 */
  isOrg?: boolean;
  /** 企业认证的人脸链接会由父组件传进来 */
  initialAuthUrl?: string;
  /** 人脸链接过期时间戳（毫秒） */
  initialExpire?: number;
  onSuccess: () => void;
}

export default function AlipayFaceModal({
  open,
  onOpenChange,
  authId,
  isOrg = false,
  initialAuthUrl,
  initialExpire,
  onSuccess,
}: AlipayFaceModalProps) {
  const [authUrl, setAuthUrl] = useState<string>(initialAuthUrl || '');
  const [isLoading, setIsLoading] = useState(!initialAuthUrl);
  const [expiry, setExpiry] = useState<number>(0);
  const [status, setStatus] = useState<'IDLE' | 'SUCCESS' | 'EXPIRED'>('IDLE');
  const [isChecking, setIsChecking] = useState(false);
  const [forceHighEc, setForceHighEc] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      if (initialAuthUrl) {
        setAuthUrl(initialAuthUrl);
        setExpiry(initialExpire || Date.now() + 600000);
        setIsLoading(false);
        setStatus('IDLE');
      } else if (!isOrg && authId) {
        // 个人认证：可通过接口获取二维码
        fetchQRCode();
      } else {
        setIsLoading(true); // 企业依赖父组件传入 initialAuthUrl
      }
    } else {
      setAuthUrl('');
      setStatus('IDLE');
      setIsLoading(false);
      setForceHighEc(false);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [open, isOrg, initialAuthUrl, authId]);

  /** 仅个人认证可刷新二维码，企业需退回表单重新提交 */
  const fetchQRCode = async () => {
    if (!authId || isOrg) return;
    setIsLoading(true);
    setStatus('IDLE');
    try {
      const res = await authService.getFaceAuthUrl(authId);
      setAuthUrl(res.auth_url);
      setExpiry(res.expire || Date.now() + 600000);
    } catch (e: any) {
      console.warn('Failed to fetch face auth url:', e);
      onOpenChange(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authUrl && status === 'IDLE') {
      timerRef.current = setInterval(() => {
        if (Date.now() > expiry) {
          setStatus('EXPIRED');
          if (timerRef.current) clearInterval(timerRef.current);
          // 企业认证过期后自动关闭弹窗，退回表单重新提交
          if (isOrg) {
            toast({
              title: '二维码已过期，请重新提交企业信息',
              variant: 'destructive',
              duration: 3000,
            });
            onOpenChange(false);
          }
        }
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [authUrl, expiry, status, isOrg, onOpenChange, toast]);

  const handleCheckStatus = async () => {
    if (isChecking) return;
    setIsChecking(true);
    try {
      if (isOrg) {
        const orgInfo = await authService.getOrgAuthInfo();
        if (orgInfo.status === 'Passed') {
          handleConfirm();
        } else if (orgInfo.status === 'FacePassed') {
          toast({ title: '正在同步信息，请稍后重试', duration: 3000 });
        } else {
          toast({ title: '请您先完成人脸识别校验', variant: 'destructive', duration: 3000 });
        }
        return;
      }

      // 个人认证检查状态
      const info = await authService.getIndividualAuthInfo();
      if (info.status === 1) {
        handleConfirm();
      } else {
        toast({ title: '请您先完成人脸识别校验', variant: 'destructive', duration: 3000 });
      }
    } catch (e: any) {
      console.warn('Failed to check status:', e);
    } finally {
      setIsChecking(false);
    }
  };

  const handleConfirm = () => {
    onSuccess();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:w-[601px] sm:max-w-[601px] bg-[#1E293B] border-none p-0 overflow-hidden rounded-2xl font-pingfang [&>button]:hidden shadow-2xl">
        {/* Header */}
        <div className="pt-6 px-6 flex items-center justify-between relative">
          <DialogTitle asChild>
            <h2 className="text-xl font-semibold text-[#F1F5F9] tracking-tight">人脸识别校验</h2>
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="w-6 h-6 p-0 hover:bg-slate-700/50 rounded-full"
            onClick={() => onOpenChange(false)}
          >
            <X className="w-5 h-5 text-slate-400" />
          </Button>
        </div>

        <div className="px-6 py-10 flex flex-col items-center">
          {/* Main Content Area */}
          <div className="flex flex-col items-center w-full min-h-[281px]">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-[281px] gap-4">
                <Loader2 className="w-8 h-8 animate-spin text-[#6E29F6]" />
                <span className="text-sm text-slate-400">正在生成认证二维码...</span>
              </div>
            ) : status === 'SUCCESS' ? (
              <div className="flex flex-col items-center justify-center h-[281px] gap-6 animate-in zoom-in-95 duration-300">
                <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <Check className="w-10 h-10 text-emerald-500" />
                </div>
                <div className="text-center space-y-2">
                  <span className="text-2xl font-semibold text-slate-100">校验通过</span>
                  <p className="text-sm text-slate-400 font-normal">您的身份已通过核验</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center w-full space-y-7.5">
                <div className="relative group">
                  <div
                    className={cn(
                      'auth-qr-shield rounded-lg shadow-xl transition-all duration-500',
                      status === 'EXPIRED' && 'blur-[3px] opacity-60 contrast-[1.1]'
                    )}
                  >
                    <AuthQrCode
                      codeUrl={authUrl}
                      errorCorrectionLevel={getQrEcLevel(isOrg, forceHighEc)}
                    />
                  </div>

                  {/* Expired Overlay (Center Icon Only) - 仅个人认证可刷新 */}
                  {status === 'EXPIRED' && !isOrg && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center animate-in fade-in zoom-in-95 duration-300">
                      <div
                        className="w-[3.5rem] h-[3.5rem] rounded-full bg-white flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all group/refresh"
                        onClick={fetchQRCode}
                      >
                        <RotateCw
                          strokeWidth={1.5}
                          className="w-[1.75rem] h-[1.75rem] text-[#6E29F6]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Status Message Line below QR code */}
                {status === 'EXPIRED' && !isOrg && (
                  <div className="flex items-center gap-1 text-[0.75rem] animate-in slide-in-from-top-2 duration-300 mt-3">
                    <span className="text-[#FF4D4F]">二维码已失效，</span>
                    <button
                      onClick={fetchQRCode}
                      className="text-[#4096FF] hover:text-[#69b1ff] underline underline-offset-4 decoration-1 transition-colors"
                    >
                      点击刷新
                    </button>
                  </div>
                )}

                <div className="w-full text-center mt-7">
                  <p className="text-sm leading-[1.7] text-[#E2E8F0] font-normal">
                    请使用支付宝App扫描以上二维码，完成人脸识别校验
                  </p>
                  <button
                    onClick={() => setForceHighEc(true)}
                    disabled={forceHighEc}
                    className={cn(
                      'text-xs text-[#6E29F6] hover:text-[#5D22D1] underline underline-offset-4 mt-2 transition-colors',
                      forceHighEc ? 'invisible' : 'visible'
                    )}
                  >
                    扫码困难？点击提升二维码清晰度
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Button */}
          <div className="mt-8 flex justify-center w-full">
            <Button
              onClick={status === 'SUCCESS' ? handleConfirm : handleCheckStatus}
              disabled={isLoading || status === 'EXPIRED' || isChecking}
              className="w-[10.125rem] h-9 bg-[#6E29F6] hover:bg-[#5D22D1] text-[#F8FAFC] text-sm font-medium rounded-md shadow-lg shadow-[#6E29F6]/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isChecking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> 正在核验...
                </>
              ) : status === 'SUCCESS' ? (
                '完成认证'
              ) : (
                '已完成刷脸认证'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>

      <style jsx global>{`
        .auth-qr-shield {
          color-scheme: only light !important;
          background-color: #ffffff !important;
          isolation: isolate;
          forced-color-adjust: none;
          print-color-adjust: exact;
          -webkit-print-color-adjust: exact;
        }

        .auth-qr-shield .auth-qr-image,
        img.auth-qr-image {
          display: block;
          opacity: 1 !important;
          mix-blend-mode: normal;
          background-color: #ffffff !important;
          forced-color-adjust: none;
          -webkit-print-color-adjust: exact;
        }

        @media (prefers-color-scheme: dark) {
          .auth-qr-shield,
          .auth-qr-shield .auth-qr-image,
          img.auth-qr-image {
            color-scheme: only light !important;
            background-color: #ffffff !important;
            filter: none;
          }
        }

        @media (inverted-colors: inverted) {
          .auth-qr-shield {
            filter: invert(1);
          }
        }
      `}</style>
    </Dialog>
  );
}
