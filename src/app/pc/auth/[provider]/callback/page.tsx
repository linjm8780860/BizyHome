'use client';
import { useEffect } from 'react';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import Cookies from 'js-cookie';
// import { encrypt } from '@/utils/encrypt';
import { useToast } from '@/components/ui/use-toast';
import { extractAuthToken } from '@/utils/oauthApiKey';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const { toast } = useToast();

  useEffect(() => {
    const handleCallback = async () => {
      const provider = params?.provider as string;
      const queryString = searchParams?.toString();

      if (!provider) {
        showErrorAndRedirect('未找到认证提供商信息');
        return;
      }

      // 优先从 window.name 读取绑定信息（跨域跳转后仍可用）
      // 如果 window.name 没有数据，则回退到 localStorage
      let isBind: string | null = null;
      let userId: string | null = null;
      let isSwitch: string | null = null;

      try {
        if (window.name && window.name.startsWith('{')) {
          const nameData = JSON.parse(window.name);
          isBind = nameData.oauth_is_bind || null;
          userId = nameData.oauth_user_id || null;
          isSwitch = nameData.oauth_is_switch || null;
          console.log('[OAuth Callback] 从 window.name 读取绑定信息:', nameData);
        }
      } catch (e) {
        console.log('[OAuth Callback] 解析 window.name 失败:', e);
      }

      // 如果 window.name 没有数据，回退到 localStorage
      if (!isBind) {
        isBind = localStorage.getItem('oauth_is_bind');
        userId = localStorage.getItem('oauth_user_id');
        isSwitch = localStorage.getItem('oauth_is_switch');
      }

      //如果是绑定流程，添加bind和userId参数
      let url = `/api/special/x/v1/auth/${provider}/callback?${queryString}&redirect_uri=${window.location.origin}`;
      if (isBind && userId) {
        url += `&bind=true&user_id=${userId}`;
      }

      console.log('[OAuth Callback] 请求URL:', url);
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
      }).catch(() => {
        showErrorAndRedirect('网络请求失败');
        return null;
      });
      if (!response || !response.ok) {
        const errorData = response ? await response.json().catch(() => ({})) : {};
        const errorMessage = errorData.message || errorData.error || '';
        showErrorAndRedirect(errorMessage);
        return;
      }
      const { data } = await response.json().catch(() => {
        showErrorAndRedirect('解析响应数据失败');
        return null;
      });

      if (data.code !== 20000) {
        router.push(`/auth/failed?message=${encodeURIComponent(data.message)}`);
        localStorage.removeItem('oauth_is_bind');
        localStorage.removeItem('oauth_user_id');
        localStorage.removeItem('oauth_is_switch');
        return;
      }

      if (data.is_bind || data.bind_success) {
        console.log(data, 'data------bindSuccess');

        // 绑定成功，清除localStorage
        localStorage.removeItem('oauth_is_bind');
        localStorage.removeItem('oauth_user_id');
        localStorage.removeItem('oauth_is_switch');

        toast({
          title: isSwitch === 'true' ? '切换成功' : '绑定成功',
          description: isSwitch === 'true' ? '三方账号切换成功' : '三方账号绑定成功',
          className: 'bg-green-500/60 text-white border-green-600',
        });

        if (window.opener) {
          window.opener.postMessage(data, '*');
          return;
        }
        // 返回到之前的页面
        const preAuthUrl = localStorage.getItem('pre_auth_url');
        if (preAuthUrl) {
          localStorage.removeItem('pre_auth_url');
          window.location.href = preAuthUrl;
        } else {
          window.history.back();
        }
        return;
      }
      if (window.opener) {
        window.opener.postMessage(data, '*');
      }
      // 取 BizyAir 登录 token：顶层 token 优先，否则 record.secretKey 兜底
      // 注意：record.secret_key_bizyair 是外部 API key，绝不能用于 auth_token
      const secretKey = extractAuthToken(data?.data);

      if (!secretKey) {
        showErrorAndRedirect('未获取到认证信息');
        return;
      }

      // const authToken = encrypt(secretKey);
      // if (location.host.search('bizyair') != -1) {
      //   Cookies.set('auth_token', secretKey as string, {
      //     expires: 30,
      //     domain: '.bizyair.cn',
      //   });
      // } else {
      if (!window.opener && !isBind) {
        Cookies.set('auth_token', secretKey as string, {
          expires: 30,
        });
      }
      // }

      router.push('/auth/success');
    };

    const showErrorAndRedirect = (message: string) => {
      router.push(`/auth/failed?message=${encodeURIComponent(message || '未知错误')}`);
    };

    handleCallback();
  }, [router, searchParams, toast, params]);

  return null;
}
