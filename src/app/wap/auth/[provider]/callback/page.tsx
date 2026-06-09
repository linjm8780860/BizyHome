'use client';
import { useEffect } from 'react';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import { encrypt } from '@/utils/encrypt';
import { useToast } from '@/components/ui/use-toast';
import { useHandleLoginSuccess } from '@/hooks/wap/useHandleLoginSuccess';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const { toast } = useToast();
  const handleLoginSuccess = useHandleLoginSuccess();
  useEffect(() => {
    const handleCallback = async () => {
      // 从路由参数中获取provider
      const provider = params?.provider as string;
      const queryString = searchParams?.toString();
      if (!provider) {
        showErrorAndRedirect('未找到认证提供商信息');
        return;
      }
      // 发送请求到API获取认证信息
      const response = await fetch(
        `/api/special/x/v1/auth/${provider}/callback?${queryString}&redirect_uri=${window.location.origin}`,
        {
          method: 'GET',
          credentials: 'include',
        }
      ).catch(() => {
        showErrorAndRedirect('网络请求失败');
        return null;
      });

      if (!response || !response.ok) {
        const errorData = response ? await response.json().catch(() => ({})) : {};
        showErrorAndRedirect(errorData.message || '认证失败');
        return;
      }

      const { data } = await response.json().catch(() => {
        showErrorAndRedirect('解析响应数据失败');
        return null;
      });
      if (!data) return;

      // 优先使用新格式的 token，如果不存在则回退到旧格式的 secretKey/secret_key
      const secretKey =
        data.data.token ||
        (data.data && data.data[0] ? data.data[0].secretKey : data.data.secret_key);
      if (!secretKey) {
        showErrorAndRedirect('未获取到认证信息');
        return;
      }
      let authToken = secretKey;

      // 没加密 加密token
      if (!(authToken as string).startsWith('v4.public')) authToken = encrypt(secretKey);
      // 处理成功逻辑
      handleLoginSuccess(authToken);
    };

    // 错误处理和重定向的辅助函数
    const showErrorAndRedirect = (message: string) => {
      console.error('OAuth回调错误:', message);
      // 跳转到登录失败页面
      router.push(`/wap/auth/failed?message=${encodeURIComponent(message || '未知错误')}`);
    };

    handleCallback();
  }, [router, searchParams, toast, params]);

  return null;
}
