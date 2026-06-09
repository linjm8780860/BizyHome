'use client';
import React, { useEffect, useRef } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { AlertCircle, Phone } from 'lucide-react';
import Image from 'next/image';
import iconSiliconflow from '@/assets/images/siliconflow_logo.svg';
import iconWechat from '@/assets/images/hugeicons--wechat.svg';
import iconGithub from '@/assets/images/btn-icon-github.svg';
// import iconGoogle from '@/assets/images/btn-icon-google.svg';
// import iconDiscord from '@/assets/images/btn-icon-discord.svg';
import { useUserStore } from '@/store/userStore';
import { useUiStore } from '@/store/uiStore';
import { openOAuthPopup } from '../homeLogin/login';

interface ThirdPartyAuthModalProps {
  onBack: () => void;
  onSuccess?: () => void;
}

const ThirdPartyAuthModal: React.FC<ThirdPartyAuthModalProps> = ({ onSuccess }) => {
  const { toast } = useToast();
  const { metadata, fetchUserMetadata } = useUserStore();
  const { openBindPhoneDialog, bindPhoneDialogOpen } = useUiStore();
  // const [bindingProvider, setBindingProvider] = useState<string | null>(null);
  const prevDialogOpenRef = useRef<boolean>(false);

  useEffect(() => {
    fetchUserMetadata(true);
  }, [fetchUserMetadata]);

  // 监听手机号绑定弹窗关闭，刷新用户数据
  useEffect(() => {
    // 当弹窗从打开变为关闭时，刷新用户数据
    if (prevDialogOpenRef.current && !bindPhoneDialogOpen) {
      fetchUserMetadata(true);
      if (onSuccess) onSuccess();
    }
    prevDialogOpenRef.current = bindPhoneDialogOpen;
  }, [bindPhoneDialogOpen, fetchUserMetadata, onSuccess]);

  // 绑定三方账号
  const handleBindProvider = async (provider: string) => {
    localStorage.setItem('pre_auth_url', window.location.href);
    const userId = metadata?.id || '';

    const isBound = isProviderBound(provider);
    localStorage.setItem('oauth_is_bind', 'true');
    localStorage.setItem('oauth_user_id', userId);
    localStorage.setItem('oauth_is_switch', isBound ? 'true' : 'false');

    // setBindingProvider(provider);
    //硅基流动平台直接调用bind_provider接口，其他平台先进行oauth认证
    if (provider === 'siliconcloud') {
      openOAuthPopup(() => undefined, {
        popupNameData: {
          oauth_is_bind: 'true',
          oauth_user_id: userId,
          oauth_is_switch: isBound ? 'true' : 'false',
        },
        onBindSuccess: async () => {
          toast({
            title: isBound ? '切换成功' : '绑定成功',
            description: isBound ? '已成功切换账号' : '已成功绑定账号',
            className: 'bg-green-500/60 text-white border-green-600',
            duration: 2000,
          });

          await fetchUserMetadata(true);
          if (onSuccess) onSuccess();
        },
        onError: data => {
          toast({
            title: data?.message || '绑定失败',
            variant: 'destructive',
            duration: 2000,
          });
        },
      });
    } else {
      const apiBase = `/special/x/v1/auth2?provider=${provider}`;
      const res = await clientFetch(apiBase);
      if (res && res.code === 20000 && res.data) {
        const authUrl = res.data;
        const popup = window.open(authUrl, 'oauthPopup', 'width=600,height=600');
        // 使用 window.name 传递绑定信息，因为 localStorage 在弹窗跨域跳转后可能无法读取
        if (popup) {
          try {
            popup.name = JSON.stringify({
              oauth_is_bind: 'true',
              oauth_user_id: userId,
              oauth_is_switch: isBound ? 'true' : 'false',
            });
          } catch (e) {
            console.log('[ThirdPartyAuthModal] 设置 popup.name 失败，回退到 localStorage:', e);
          }
        }

        const handleMessage = async (event: MessageEvent) => {
          // 检查消息是否来自我们的弹窗
          if (!event.data || typeof event.data !== 'object') return;

          const data = event.data;
          console.log('收到OAuth回调消息:', data);

          // 检查是否是绑定成功的响应
          if (data.code === 20000 || data.is_bind || data.bind_success) {
            // 移除事件监听
            window.removeEventListener('message', handleMessage);

            if (popup) {
              popup.close();
            }
            toast({
              title: isBound ? '切换成功' : '绑定成功',
              description: isBound ? '已成功切换账号' : '已成功绑定账号',
              className: 'bg-green-500/60 text-white border-green-600',
              duration: 2000,
            });

            // 刷新用户数据以更新绑定按钮状态
            await fetchUserMetadata(true);
            if (onSuccess) onSuccess();
          } else if (data.code && data.code !== 20000) {
            // 绑定失败
            window.removeEventListener('message', handleMessage);

            if (popup) {
              popup.close();
            }

            toast({
              title: data.message,
              variant: 'destructive',
              duration: 2000,
            });
          }
        };

        window.addEventListener('message', handleMessage);
      }
      // window.location.href = `${apiBase}?provider=${provider}`;
    }
  };

  // 检查三方平台绑定状态
  const isProviderBound = (provider: string): boolean => {
    if (!metadata?.third_party_binds) return false;
    return !!metadata.third_party_binds[provider as keyof typeof metadata.third_party_binds];
  };

  // 检查手机号是否已绑定
  const isPhoneBound = (): boolean => {
    return !!metadata?.third_party_binds?.phone;
  };

  // 处理手机号绑定
  const handleBindPhone = () => {
    // 关闭三方账号绑定弹窗
    const { closeThirdPartyAuthDialog } = useUiStore.getState();
    closeThirdPartyAuthDialog();
    // 打开手机号绑定弹窗
    openBindPhoneDialog();
  };

  const getProviderDetails = (provider: string) => {
    const details: Record<string, { name: string; icon: any; color: string }> = {
      siliconcloud: {
        name: '硅基流动',
        icon: iconSiliconflow,
        color: 'bg-[#6D28D9] hover:bg-[#6D28D9]/80',
      },
      wechat: {
        name: '微信',
        icon: iconWechat,
        color: 'bg-[#5AA65A] hover:bg-[#5AA65A]/80',
      },
      github: {
        name: 'GitHub',
        icon: iconGithub,
        color: 'bg-[#333333] hover:bg-[#333333]/80',
      },
      //   'google': {
      //     name: 'Google',
      //     icon: iconGoogle,
      //     color: 'bg-[#DB4437] hover:bg-[#DB4437]/80'
      //   },
      //   'discord': {
      //     name: 'Discord',
      //     icon: iconDiscord,
      //     color: 'bg-[#5B64EC] hover:bg-[#5B64EC]/80'
      //   }
    };
    return (
      details[provider] || {
        name: provider,
        icon: iconSiliconflow,
        color: 'bg-gray-500 hover:bg-gray-500/80',
      }
    );
  };

  // 解绑三方账号
  const handleUnbindProvider = async (provider: string) => {
    try {
      await clientFetch('/x/v1/user/remove_provider', {
        method: 'POST',
        body: {
          provider,
        },
      });
      toast({
        title: '解绑成功',
        description: '已成功解绑账号',
        className: 'bg-green-500/60 text-white border-green-600',
      });
      // 刷新用户数据
      await fetchUserMetadata(true);
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('解绑失败:', error);
      // toast({
      //   title: '解绑失败',
      //   description: '请稍后再试',
      //   variant: 'destructive',
      // });
    }
  };

  const renderProviderRow = (provider: string) => {
    const isBound = isProviderBound(provider);
    const isSiliconflow = provider === 'siliconcloud';
    const { name, icon, color } = getProviderDetails(provider);

    const isPhone = isPhoneBound();
    const isSiliconBound = isProviderBound('siliconcloud');
    const isWechatBound = isProviderBound('wechat');

    // 判断是否显示解绑按钮
    let showUnbind = false;
    if (isBound) {
      if (isPhone) {
        // 如果用户已经绑定了手机号，所有其他已经绑定的三方都显示解绑
        showUnbind = true;
      } else {
        // 如果用户没有绑定手机号
        if (provider === 'wechat' && isSiliconBound && isWechatBound) {
          // 如果siliconcloud和wechat都绑定了，那么wechat显示解绑
          showUnbind = true;
        }
        // 其他情况（只绑定了一个，或者siliconcloud在没手机号且都绑定的情况下）不显示解绑
      }
    }

    return (
      <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/50 mb-3">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-700">
            <Image src={icon} alt={name} className={isSiliconflow ? 'w-7 h-7' : 'w-5 h-5'} />
          </div>
          <div className="ml-3">
            <h3 className="text-base font-medium">{name}</h3>
            {isBound && <p className="text-xs text-gray-400">已绑定账号</p>}
          </div>
        </div>

        {isBound ? (
          showUnbind ? (
            <Button
              variant="destructive"
              size="default"
              className="px-4 min-w-24"
              onClick={() => handleUnbindProvider(provider)}
            >
              解绑
            </Button>
          ) : (
            <Button variant="destructive" size="default" className="px-4 min-w-24" disabled>
              已绑定
            </Button>
          )
        ) : (
          <Button
            className={`px-4 min-w-24 text-white ${color}`}
            size="default"
            onClick={() => handleBindProvider(provider)}
          >
            绑定
          </Button>
        )}
      </div>
    );
  };

  // 渲染手机号绑定行
  const renderPhoneRow = () => {
    const isBound = isPhoneBound();

    return (
      <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/50 mb-3">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-700">
            <Phone className="w-5 h-5 text-slate-300" />
          </div>
          <div className="ml-3">
            <h3 className="text-base font-medium">手机号</h3>
            {isBound && <p className="text-xs text-gray-400">已绑定账号</p>}
          </div>
        </div>

        {isBound ? (
          <Button
            className="px-4 min-w-24 text-white bg-violet-600 hover:bg-violet-500"
            size="default"
            onClick={handleBindPhone}
          >
            换绑
          </Button>
        ) : (
          <Button
            className="px-4 min-w-24 text-white bg-violet-600 hover:bg-violet-500"
            size="default"
            onClick={handleBindPhone}
          >
            绑定
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">三方账号</h2>
      </div>

      <div className="space-y-4">
        <div className="flex items-center p-4 bg-slate-800/30 rounded-lg mb-6">
          <AlertCircle className="w-5 h-5 mr-2 text-amber-500 flex-shrink-0" />
          <p className="text-sm text-gray-300">
            绑定三方账号后，您可以使用这些账号直接登录BizyAir，无需重新注册。
          </p>
        </div>

        <div>
          {/* 手机号 */}
          {renderPhoneRow()}

          {/* 硅基流动 */}
          {renderProviderRow('siliconcloud')}

          {/* 微信 */}
          {renderProviderRow('wechat')}

          {/* {renderProviderRow('github')} */}

          {/* {renderProviderRow('google')}
          

          {renderProviderRow('discord')} */}
        </div>
      </div>
    </div>
  );
};

export default ThirdPartyAuthModal;
