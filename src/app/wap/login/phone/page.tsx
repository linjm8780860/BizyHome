'use client';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
// import iconDiscord from '@/assets/images/btn-icon-discord.svg'
// import iconGithub from '@/assets/images/btn-icon-github.svg'
// import iconGoogle from '@/assets/images/btn-icon-google.svg'
import { useRouter } from 'next/navigation';
import { IconChevronLeft } from '@tabler/icons-react';
import logo from '@/assets/images/logo.png';
import { Input } from '@/components/ui/input';
import { clientFetch } from '@/utils/clientFetch';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { useUserStore } from '@/store/userStore';

export default function LoginPage() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const { fetchUserMetadata } = useUserStore();
  const phoneRef = useRef(phone);
  useEffect(() => {
    phoneRef.current = phone;
  }, [phone]);

  const captchaInstanceRef = useRef<any>(null);

  const [countdown, setCountdown] = useState(0); // 倒计时
  const [loadingSms, setLoadingSms] = useState(false);
  const [loadingLogin, setLoading] = useState(false);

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
  const handleLogin = async () => {
    if (!phone) return showErrorToast('请输入手机号');
    if (!/^1[3-9]\d{9}$/.test(phone)) return showErrorToast('请输入正确的手机号');
    if (!smsCode) return showErrorToast('请输入短信验证码');

    setLoading(true);
    try {
      const response = await clientFetch('/x/v1/user/bind_phone', {
        method: 'POST',
        body: {
          phone,
          code: smsCode,
        },
      });
      console.log(response);
      if (response && response.code === 20000) {
        showSuccessToast('绑定成功');
        // 刷新用户信息
        await fetchUserMetadata(true);
        // 清空表单
        setPhone('');
        setSmsCode('');
        // 转到 成功页面
        router.push('/wap/auth/success');
      }
    } catch (error: any) {
      console.error('绑定手机号失败:', error);
      // showErrorToast(error?.message || '绑定失败，请重试');
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="relative flex flex-col min-h-screen bg-slate-950 overflow-hidden">
      {/* 顶部导航 */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center px-4 bg-transparent z-20">
        <button
          onClick={() => {
            router.replace('/');
          }}
          className="flex items-center justify-center"
        >
          <IconChevronLeft size={24} />
        </button>
        <div className="mx-auto flex items-center">
          <Image src={logo} alt="BizyAir" width={80} height={24} />
        </div>
      </div>

      {/* 绑定 */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 z-10 relative">
        <div className="col-span-14 md:col-span-7 p-8 md:p-10 relative h=[512px] md:h-[512px]">
          <div className="text-white text-2xl font-semibold mb-6">绑定手机号</div>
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

            <button
              onClick={handleLogin}
              disabled={loadingLogin}
              className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingLogin ? '绑定中...' : '确认绑定'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
