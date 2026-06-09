'use client';

import Cookies from 'js-cookie';
import { useCallback, useEffect, useRef, useState } from 'react';
import BindPhoneDialog from '@/components/pc/models/homeLogin/BindPhoneDialog';
import LoginDialog from '@/components/pc/models/homeLogin/LoginDialog';
import LoginForm from '@/components/pc/models/homeLogin/LoginForm';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { clientFetch } from '@/utils/clientFetch';
import { ApiKeyRecord, extractBizyAirApiKey, getFirstApiKeyRecord } from '@/utils/oauthApiKey';

type OAuthPayload = {
  code: number;
  message: string;
  data: Array<ApiKeyRecord & { secret_key_bizyair: string }>;
};

const createOAuthPayload = (apiKey: string, record?: ApiKeyRecord): OAuthPayload => ({
  code: 20000,
  message: 'Ok',
  data: [
    {
      ...(record || {}),
      secret_key_bizyair: apiKey,
    },
  ],
});

// 注：postMessage 的 targetOrigin 在这里只能用 '*'。
// 因为本页是被外部站点（如 account.siliconflow.cn）通过 window.open 打开做授权回传，
// 没有可靠的方式拿到 opener 的真实 origin（document.referrer 受 Referrer-Policy 影响不可信，
// 也无法从 query 里拿到外部接入方的 origin 白名单）。
// 接入方需要自行在 opener 端校验 event.origin 是否为 BizyAir 域名后再使用数据。
const POST_MESSAGE_TARGET = '*';

export default function OAuthPage() {
  const [message, setMessage] = useState('正在检查登录状态...');
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const openLoginDialog = useUiStore(state => state.openLoginDialog);
  const isFetchingRef = useRef(false);
  const hasPostedRef = useRef(false);

  const requestLogin = useCallback(() => {
    setMessage('请先登录 BizyAir，登录成功后会自动继续授权...');
    openLoginDialog();
  }, [openLoginDialog]);

  const postToOpener = useCallback((apiKey: string, record?: ApiKeyRecord) => {
    if (!window.opener || window.opener.closed) return false;

    window.opener.postMessage(createOAuthPayload(apiKey, record), POST_MESSAGE_TARGET);
    window.setTimeout(() => window.close(), 300);
    return true;
  }, []);

  const exportFirstApiKey = useCallback(async () => {
    if (hasPostedRef.current || isFetchingRef.current) return;

    if (!Cookies.get('auth_token')) {
      requestLogin();
      return;
    }

    isFetchingRef.current = true;
    setMessage('正在获取 API Key...');

    try {
      const response = await clientFetch('/x/v1/api_key', {
        method: 'GET',
        param: {
          current: 1,
          page_size: 1,
        },
        skipShowErrorToast: true,
        skipErrorCodeHandler: true,
      });

      if (response?.code === 401 || response?.code === '401') {
        requestLogin();
        return;
      }

      const firstRecord = getFirstApiKeyRecord(response?.data);
      const apiKey = extractBizyAirApiKey(response?.data);

      if (!apiKey) {
        throw new Error('未找到可用的 API Key');
      }

      hasPostedRef.current = true;
      const sent = postToOpener(apiKey, firstRecord);
      if (sent) {
        setMessage('授权完成，正在关闭窗口...');
      } else {
        // 没有 opener（比如用户直接在浏览器输入了 /oauth）：引导去 API Key 页面
        setMessage('未检测到授权来源窗口，即将跳转到 API Key 管理页...');
        window.setTimeout(() => {
          window.location.href = '/user/api-key';
        }, 1500);
      }
    } catch (error) {
      const errorCode = (error as Error & { code?: number | string })?.code;
      if (errorCode === 401 || errorCode === '401') {
        requestLogin();
        return;
      }

      const errorMessage = error instanceof Error ? error.message : '获取 API Key 失败';
      setMessage(`获取 API Key 失败：${errorMessage}`);
    } finally {
      isFetchingRef.current = false;
    }
  }, [postToOpener, requestLogin]);

  useEffect(() => {
    // 未登录时不主动触发，等用户在 LoginDialog 完成登录后由 isAuthenticated 变化再驱动
    if (!isAuthenticated && !Cookies.get('auth_token')) {
      requestLogin();
      return;
    }
    exportFirstApiKey();
  }, [exportFirstApiKey, isAuthenticated, requestLogin]);

  return (
    <main className="flex min-h-full items-center justify-center bg-[#020617] px-4 text-center text-sm text-slate-400">
      <p>{message}</p>
      <LoginDialog>
        <LoginForm disableThirdPartyLogin />
      </LoginDialog>
      <BindPhoneDialog />
    </main>
  );
}
