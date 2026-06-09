'use client';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
// import iconDiscord from '@/assets/images/btn-icon-discord.svg'
// import iconGithub from '@/assets/images/btn-icon-github.svg'
// import iconGoogle from '@/assets/images/btn-icon-google.svg'
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { IconChevronLeft } from '@tabler/icons-react';
import logo from '@/assets/images/logo.png';
import iconSiliconflow from '@/assets/images/siliconflow_logo.svg';
import iconWechat from '@/assets/images/hugeicons--wechat.svg';
import { Input } from '@/components/ui/input';
import { clientFetch } from '@/utils/clientFetch';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { encrypt } from '@/utils/encrypt';
import { useHandleLoginSuccess } from '@/hooks/wap/useHandleLoginSuccess';

export default function LoginPage() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const phoneRef = useRef(phone);
  useEffect(() => {
    phoneRef.current = phone;
  }, [phone]);

  const captchaInstanceRef = useRef<any>(null);

  const [countdown, setCountdown] = useState(0); // 倒计时
  const [loadingSms, setLoadingSms] = useState(false);
  const [loadingLogin, setLoadingLogin] = useState(false);

  const getSmsButtonText = () => {
    if (loadingSms) return '发送中...';
    if (countdown > 0) return `${countdown}s`;
    return '获取验证码';
  };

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
  // 发送验证码
  const sendSmsCode = useCallback(
    async (captchaVerifyParam: string, phoneValue: string, sceneId: string) => {
      setLoadingSms(true);
      try {
        const response = await clientFetch('/x/v1/auth/sms', {
          method: 'POST',
          body: {
            phone: phoneValue,
            captcha_type: 'aliyun',
            captcha_key: sceneId,
            captcha_code: captchaVerifyParam,
          },
        });
        if (response && response.code === 20000) {
          showSuccessToast('验证码已发送');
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
  };

  const handleGetSmsCode = () => {
    if (!phone) return showErrorToast('请输入手机号');
    if (!/^1[3-9]\d{9}$/.test(phone)) return showErrorToast('请输入正确的手机号');
    if (countdown > 0) return;
    showCaptcha();
  };
  const handleLoginSuccess = useHandleLoginSuccess();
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
  // Siliconflow
  const handleSiliconflowLogin = async () => {
    let clientId = 'SFtNABXGEb5rZxogl8p3cM';

    if (location.origin == 'http://localhost:3000') {
      clientId = 'SF1RAE3KAmVBGTTHRkAL87';
    }
    if (location.origin == 'https://uat87.bizyair.cn') {
      clientId = 'SFa3AZe1W4bGz1HjM4xMt5';
    }
    if (location.origin == 'http://192.168.20.39:3000') {
      clientId = 'SFxCEfF3igUkbZcL4ZV1qp';
    }
    const ACCOUNT_ENDPOINT = 'https://account.siliconflow.cn';
    const authUrl = `${ACCOUNT_ENDPOINT}/oauth?client_id=${clientId}&redirect_uri=${encodeURIComponent(window.location.origin + '/auth/callback')}`;
    // 在移动端直接重定向而不是使用弹窗
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = authUrl;
      return;
    }
    // 桌面端仍使用弹窗方式
    const popup = window.open(authUrl, 'oauthPopup', 'width=600,height=600');

    // 创建一个事件监听器的引用以便后续移除
    const messageHandler = async (event: MessageEvent) => {
      if (
        event.data &&
        typeof event.data === 'object' &&
        Array.isArray(event.data) &&
        event.data.length > 0 &&
        event.data[0]['secretKey'] !== undefined
      ) {
        const authToken = encrypt(event.data[0]['secretKey']);
        Cookies.set('auth_token', authToken as string, {
          secure: window.location.protocol === 'https:',
        });

        // 移除事件监听器
        window.removeEventListener('message', messageHandler);

        if (popup) {
          popup.close();
          router.push('/');
        }
      }
    };

    // 添加事件监听器
    window.addEventListener('message', messageHandler);

    // 如果弹窗被阻止或关闭，确保清理监听器
    if (!popup) {
      showErrorToast('弹窗被阻止，请允许弹窗或尝试使用其他登录方式');
      window.removeEventListener('message', messageHandler);
    }
  };

  // 微信
  const isWeChatBrowser = () => {
    const ua = navigator.userAgent.toLowerCase();
    return /micromessenger/.test(ua) && !/wxwork\//.test(ua);
  };
  const handleWechatLogin = async () => {
    window.location.href = '/api/special/x/v1/auth?provider=h5wechat';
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

  return (
    <div className="relative flex flex-col min-h-screen bg-slate-950 overflow-hidden">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-transparent z-20">
        <button onClick={() => router.back()} className="flex items-center justify-center">
          <IconChevronLeft size={24} />
        </button>
        <div className="mx-auto flex items-center">
          <Image src={logo} alt="BizyAir" width={80} height={24} />
        </div>
      </div>

      {/* 登录选项 - */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 mt-24 z-10 relative">
        <div className="col-span-14 md:col-span-7 p-8 md:p-10 relative h=[512px] md:h-[512px]">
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
                className="min-w-16 h-12 px-4 whitespace-nowrap rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {getSmsButtonText()}
              </button>
            </div>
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
              {isWeChatBrowser() && (
                <button
                  onClick={handleWechatLogin}
                  className="flex-1 h-11 rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center gap-2"
                >
                  <Image src={iconWechat} alt="wechat" className="w-4 h-4" />
                  微信登录
                </button>
              )}
              <button
                onClick={handleSiliconflowLogin}
                className="flex-1 h-11 rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center gap-2"
              >
                <Image src={iconSiliconflow} alt="siliconflow" className="w-4 h-4" />
                SiliconFlow
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
