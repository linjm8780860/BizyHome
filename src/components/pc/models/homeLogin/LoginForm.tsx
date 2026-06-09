'use client';

import Image from 'next/image';
import logo from '@/assets/images/logo.png';
import loginBg from '@/assets/images/login-bg.png';
import iconSiliconflow from '@/assets/images/siliconflow_logo.svg';
import iconWechat from '@/assets/images/hugeicons--wechat.svg';
import { Input } from '@/components/ui/input';
import { useEffect, useRef, useState, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { showErrorToast } from '@/utils/toast';
import { useHandleLoginSuccess } from './useHandleLoginSuccess';
import { openOAuthPopup, openOAuthPopupWx } from './login';
import Cookies from 'js-cookie';

interface LoginFormProps {
  disableThirdPartyLogin?: boolean;
}

export default function LoginForm({ disableThirdPartyLogin = false }: LoginFormProps) {
  const handleLoginSuccess = useHandleLoginSuccess();

  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const phoneRef = useRef(phone);
  useEffect(() => {
    phoneRef.current = phone;
  }, [phone]);

  const captchaInstanceRef = useRef<any>(null);
  const captchaElementRef = useRef<HTMLDivElement>(null);

  const [countdown, setCountdown] = useState(0);
  const [loadingSms, setLoadingSms] = useState(false);
  const [loadingLogin, setLoadingLogin] = useState(false);

  const resetCaptcha = useCallback(() => {
    const inst = captchaInstanceRef.current;
    if (inst) {
      if (typeof inst.reset === 'function') inst.reset();
      else if (typeof inst.reload === 'function') inst.reload();
    }
  }, []);

  const hideCaptcha = useCallback(() => {
    const inst = captchaInstanceRef.current;
    if (inst) {
      if (typeof inst.hide === 'function') inst.hide();
    }
  }, []);

  const sendSmsCode = useCallback(
    async (captchaVerifyParam: string, phoneValue: string, sceneId: string) => {
      setLoadingSms(true);
      try {
        const response = await clientFetch('/x/v1/auth/sms', {
          method: 'POST',
          skipShowErrorToast: true,
          body: {
            phone: phoneValue,
            captcha_type: 'aliyun',
            captcha_key: sceneId,
            captcha_code: captchaVerifyParam,
          },
        });
        if (response && response.code === 20000) {
          // showSuccessToast('验证码已发送');
          setCountdown(60);
          const timer = setInterval(() => {
            setCountdown(prev => {
              if (prev <= 1) {
                clearInterval(timer);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
          hideCaptcha();
          return { captchaResult: true, bizResult: true };
        }
        // showErrorToast(response?.message || '验证码发送失败');
        resetCaptcha();
        return { captchaResult: false, bizResult: false };
      } catch {
        // showErrorToast('验证码发送失败，请稍后重试');
        resetCaptcha();
        return { captchaResult: false, bizResult: false };
      } finally {
        setLoadingSms(false);
      }
    },
    [hideCaptcha, resetCaptcha]
  );

  const initAliyunCaptcha = useCallback(async () => {
    if (globalThis.window !== undefined && (globalThis as any).initAliyunCaptcha) {
      try {
        const sceneId = process.env.NEXT_PUBLIC_ALIYUN_CAPTCHA_SCENE_ID || 'hgdjfy2x';
        const captcha = await (globalThis as any).initAliyunCaptcha({
          SceneId: sceneId,
          mode: 'popup',
          element: '#captcha-element',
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
                return { captchaResult: result.captchaResult, bizResult: result.bizResult };
              } catch {
                resetCaptcha();
                return { captchaResult: false, bizResult: false };
              }
            } else {
              showErrorToast('请先输入手机号');
              resetCaptcha();
              return { captchaResult: false, bizResult: false };
            }
          },
          onError: () => {
            showErrorToast('验证码初始化失败，请刷新页面重试');
            resetCaptcha();
          },
        });
        if (captcha) {
          captchaInstanceRef.current = captchaInstanceRef.current || captcha;
        }
        return captcha;
      } catch {
        showErrorToast('验证码初始化失败');
        resetCaptcha();
      }
    } else {
      showErrorToast('验证码脚本未加载');
    }
  }, [hideCaptcha, resetCaptcha, sendSmsCode]);

  const showCaptcha = async () => {
    if (captchaInstanceRef.current) {
      const inst = captchaInstanceRef.current;
      if (typeof inst.showCaptcha === 'function') return inst.showCaptcha();
      if (typeof inst.show === 'function') return inst.show();
    } else {
      await initAliyunCaptcha();
    }
    const btn = document.getElementById('captcha-button') as HTMLButtonElement | null;
    btn?.click();
  };

  const handleGetSmsCode = () => {
    if (!phone) return showErrorToast('请输入手机号');
    if (!/^1[3-9]\d{9}$/.test(phone)) return showErrorToast('请输入正确的手机号');
    if (countdown > 0) return;
    showCaptcha();
  };

  const handleLogin = async () => {
    if (!phone) return showErrorToast('请输入手机号');
    if (!/^1[3-9]\d{9}$/.test(phone)) return showErrorToast('请输入正确的手机号');
    if (!smsCode) return showErrorToast('请输入短信验证码');

    setLoadingLogin(true);
    try {
      const response = await clientFetch('/x/v1/auth/token', {
        method: 'POST',
        body: { phone, code: smsCode, invite_code: inviteCode || undefined },
      });
      if (response && response.code === 20000 && response.data?.token) {
        await handleLoginSuccess(response.data.token);
      } else {
        showErrorToast(response?.message || '登录失败，请重试');
      }
    } finally {
      setLoadingLogin(false);
    }
  };

  const openOAuth = () => {
    if (disableThirdPartyLogin) return;

    Cookies.remove('abtest', { domain: '.bizyair.cn' });
    Cookies.remove('_gothic_session');
    openOAuthPopup(async (key: string) => {
      if (key) await handleLoginSuccess(key);
    });
  };
  const handleWechatLogin = () => {
    if (disableThirdPartyLogin) return;

    Cookies.remove('abtest', { domain: '.bizyair.cn' });
    Cookies.remove('_gothic_session');
    openOAuthPopupWx(async (key: string) => {
      if (key) await handleLoginSuccess(key);
    });
  };

  useEffect(() => {
    const checkScriptLoaded = () => {
      if (globalThis.window !== undefined && (globalThis as any).initAliyunCaptcha) {
        initAliyunCaptcha();
      } else {
        setTimeout(checkScriptLoaded, 100);
      }
    };
    const timer = setTimeout(checkScriptLoaded, 1000);
    return () => clearTimeout(timer);
  }, [initAliyunCaptcha]);

  useEffect(() => {
    const inviteCode = new URLSearchParams(window.location.search).get('invite');
    setInviteCode(inviteCode || '');
  }, []);

  const getSmsButtonText = () => {
    if (loadingSms) return '发送中...';
    if (countdown > 0) return `${countdown}s`;
    return '获取验证码';
  };

  const thirdPartyButtonClass = `flex-1 h-11 rounded-xl border border-slate-700 text-slate-200 flex items-center justify-center gap-2 ${
    disableThirdPartyLogin ? 'cursor-not-allowed opacity-50' : 'hover:bg-slate-800'
  }`;

  return (
    <div className="flex min-h-[512px] w-full">
      <div className="relative hidden w-[42%] flex-shrink-0 overflow-hidden rounded-l-2xl bg-gradient-to-b from-slate-900 to-slate-950 md:block">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(80% 60% at 0% 0%, rgba(88,28,135,0.35) 0%, rgba(2,6,23,0) 60%), radial-gradient(70% 60% at 100% 100%, rgba(59,130,246,0.35) 0%, rgba(2,6,23,0) 60%)',
          }}
        />
        <Image
          src={loginBg}
          alt="BizyAir"
          width={100}
          height={100}
          className="absolute inset-0 h-full w-[auto] object-cover"
        />
        <div className="relative h-full p-8 flex items-center justify-end">
          <div className="flex items-center pt-16">
            <Image src={logo} alt="BizyAir" width={142} height={42} />
          </div>
        </div>
      </div>
      <div className="relative flex w-full flex-col p-8 md:w-[58%] md:p-10">
        <div className="text-white text-2xl font-semibold mb-6">验证码登录</div>
        <div className="space-y-4">
          <div>
            <Input
              type="tel"
              placeholder="您的手机号"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className="h-12 rounded-xl bg-slate-900/70 border-slate-800 focus:ring-2 focus:ring-violet-600 px-4 text-slate-200 placeholder:text-slate-500"
            />
          </div>
          <div className="flex gap-3">
            <Input
              type="text"
              placeholder="短信验证码"
              value={smsCode}
              onChange={e => setSmsCode(e.target.value)}
              className="flex-1 h-12 rounded-xl bg-slate-900/70 border-slate-800 focus:ring-2 focus:ring-violet-600 px-4 text-slate-200 placeholder:text-slate-500"
            />
            <button
              onClick={handleGetSmsCode}
              disabled={countdown > 0 || loadingSms}
              className="h-12 px-4 whitespace-nowrap rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {getSmsButtonText()}
            </button>
          </div>
          {/* <div>
            <Input
              type="text"
              placeholder="邀请码（选填）"
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value)}
              className="h-12 rounded-xl bg-slate-900/70 border-slate-800 focus:ring-2 focus:ring-violet-600 px-4 text-slate-200 placeholder:text-slate-500"
            />
          </div> */}
          <p className="text-xs text-slate-400 pt-16">
            登录即代表同意{' '}
            <a
              className="text-violet-400 hover:text-violet-300"
              href="/user-agreement"
              target="_blank"
              rel="noreferrer"
            >
              用户协议
            </a>
            <span className="mx-1">和</span>{' '}
            <a
              className="text-violet-400 hover:text-violet-300"
              href="/privacy-policy"
              target="_blank"
              rel="noreferrer"
            >
              隐私政策
            </a>
          </p>
          <button
            onClick={handleLogin}
            disabled={loadingLogin}
            className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingLogin ? '登录中...' : '登录 / 注册'}
          </button>
        </div>
        <div className="mt-6">
          <div className="text-center text-slate-400 mb-3">其他登录方式</div>
          <div className="flex gap-3">
            <button
              onClick={handleWechatLogin}
              disabled={disableThirdPartyLogin}
              title={disableThirdPartyLogin ? '当前为第三方授权流程，请使用手机号登录' : undefined}
              className={thirdPartyButtonClass}
            >
              <Image src={iconWechat} alt="wechat" className="w-4 h-4" />
              微信登录
            </button>
            <button
              onClick={openOAuth}
              disabled={disableThirdPartyLogin}
              title={disableThirdPartyLogin ? '当前为第三方授权流程，请使用手机号登录' : undefined}
              className={thirdPartyButtonClass}
            >
              <Image src={iconSiliconflow} alt="siliconflow" className="w-4 h-4" />
              SiliconFlow
            </button>
          </div>
        </div>
      </div>
      <div
        id="captcha-element"
        ref={captchaElementRef}
        className="absolute w-0 h-0 overflow-hidden"
        aria-hidden
      />
      <button
        id="captcha-button"
        type="button"
        className="hidden"
        aria-label="Trigger captcha verification"
      />
    </div>
  );
}
