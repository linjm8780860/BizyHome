'use client';

import { useState, useRef, useEffect } from 'react';
import { showErrorToast } from '@/utils/toast';
import { clientFetch } from '@/utils/clientFetch';

interface SmsCodeButtonProps {
  readonly phone: string;
  readonly onSendSuccess?: () => void;
  readonly sceneId?: string;
  readonly captchaElementId?: string;
  readonly captchaButtonId?: string;
  readonly scene?: string;
  readonly disabled?: boolean;
}

/**
 * 可复用的获取短信验证码按钮组件
 */
export default function SmsCodeButton({
  phone,
  onSendSuccess,
  sceneId = process.env.NEXT_PUBLIC_ALIYUN_CAPTCHA_SCENE_ID || 'hgdjfy2x',
  captchaElementId = 'captcha-element',
  captchaButtonId = 'captcha-button',
  scene,
  disabled = false,
}: SmsCodeButtonProps) {
  const [countdown, setCountdown] = useState(0);
  const [loadingSms, setLoadingSms] = useState(false);
  const captchaInstanceRef = useRef<any>(null);
  const phoneRef = useRef(phone);

  useEffect(() => {
    phoneRef.current = phone;
  }, [phone]);

  const resetCaptcha = () => {
    const inst = captchaInstanceRef.current;
    if (inst) {
      if (typeof inst.reset === 'function') inst.reset();
      else if (typeof inst.reload === 'function') inst.reload();
    }
  };
  const hideCaptcha = () => {
    const inst = captchaInstanceRef.current;
    if (inst) {
      if (typeof inst.hide === 'function') inst.hide();
    }
  };

  // 初始化阿里云验证码
  const initAliyunCaptcha = async () => {
    if (globalThis.window !== undefined && (globalThis as any).initAliyunCaptcha) {
      try {
        const captcha = await (globalThis as any).initAliyunCaptcha({
          SceneId: sceneId,
          mode: 'popup', // 弹出式
          element: `#${captchaElementId}`,
          getInstance: (instance: any) => {
            captchaInstanceRef.current = instance;
          },
          captchaVerifyCallback: async (captchaVerifyParam: string) => {
            const currentPhone = phoneRef.current;
            if (currentPhone) {
              try {
                const result = await sendSmsCode(captchaVerifyParam, currentPhone, sceneId);
                const verified = Boolean(result?.bizResult);
                if (verified) {
                  hideCaptcha();
                } else {
                  resetCaptcha();
                }
                return {
                  captchaResult: result.captchaResult,
                  bizResult: result.bizResult,
                };
              } catch {
                resetCaptcha();
                return {
                  captchaResult: false,
                  bizResult: false,
                };
              }
            } else {
              showErrorToast('请先输入手机号');
              resetCaptcha();
              return {
                captchaResult: false,
                bizResult: false,
              };
            }
          },
          onError: () => {
            resetCaptcha();
          },
        });
        if (captcha) {
          captchaInstanceRef.current = captchaInstanceRef.current || captcha;
        }
        return captcha;
      } catch {
        resetCaptcha();
      }
    }
  };

  // 显示验证码弹窗
  const showCaptcha = async () => {
    if (captchaInstanceRef.current) {
      const inst = captchaInstanceRef.current;
      if (typeof inst.showCaptcha === 'function') return inst.showCaptcha();
      if (typeof inst.show === 'function') return inst.show();
    } else {
      await initAliyunCaptcha();
    }
    // 兜底：触发隐藏按钮
    const btn = document.getElementById(captchaButtonId) as HTMLButtonElement | null;
    btn?.click();
  };

  // 发送短信验证码
  const sendSmsCode = async (
    captchaVerifyParam: string,
    phoneValue: string,
    sceneIdValue: string
  ) => {
    setLoadingSms(true);
    try {
      const response = await clientFetch('/x/v1/auth/sms', {
        method: 'POST',
        body: {
          phone: phoneValue,
          captcha_type: 'aliyun',
          captcha_key: sceneIdValue,
          captcha_code: captchaVerifyParam,
          scene,
        },
        skipShowErrorToast: true,
      });
      if (response && response.code === 20000) {
        setCountdown(60);
        // 开始倒计时
        const timer = setInterval(() => {
          setCountdown(prev => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        // 调用成功回调
        onSendSuccess?.();
        hideCaptcha();
        // 返回验证结果
        return {
          captchaResult: true,
          bizResult: true,
        };
      } else {
        resetCaptcha();
        return {
          captchaResult: false,
          bizResult: false,
        };
      }
    } catch {
      resetCaptcha();
      return {
        captchaResult: false,
        bizResult: false,
      };
    } finally {
      setLoadingSms(false);
    }
  };

  // 点击获取验证码按钮，显示验证码
  const handleGetSmsCode = () => {
    if (!phone) {
      showErrorToast('请输入手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      showErrorToast('请输入正确的手机号');
      return;
    }
    if (countdown > 0) {
      return;
    }
    showCaptcha();
  };

  // 组件挂载时初始化验证码
  useEffect(() => {
    // 等待阿里云验证码脚本加载完成
    const checkScriptLoaded = () => {
      if (globalThis.window !== undefined && (globalThis as any).initAliyunCaptcha) {
        initAliyunCaptcha();
      } else {
        // 如果脚本还没加载，等待一下再试
        setTimeout(checkScriptLoaded, 100);
      }
    };

    // 延迟初始化，确保脚本已加载
    const timer = setTimeout(checkScriptLoaded, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <button
        onClick={handleGetSmsCode}
        disabled={disabled || countdown > 0 || loadingSms}
        className="h-12 px-4 whitespace-nowrap rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {(() => {
          if (loadingSms) return '发送中...';
          if (countdown > 0) return `${countdown}s`;
          return '获取验证码';
        })()}
      </button>
      {/* 阿里云验证码容器与隐藏触发按钮（用于兜底触发） */}
      <div id={captchaElementId} className="absolute w-0 h-0 overflow-hidden" aria-hidden />
      <button id={captchaButtonId} type="button" className="hidden" />
    </>
  );
}
