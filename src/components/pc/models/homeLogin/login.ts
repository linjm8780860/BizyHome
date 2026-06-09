import { clientFetch } from '@/utils/clientFetch';

interface OAuthPopupOptions {
  popupNameData?: Record<string, string>;
  onBindSuccess?: (data: any) => void | Promise<void>;
  onError?: (data: any) => void | Promise<void>;
}

export const openOAuthPopup = async (
  setKey: (key: string) => void,
  options?: OAuthPopupOptions
) => {
  let clientId = 'SFtNABXGEb5rZxogl8p3cM';
  if (location.origin == 'https://uat87.bizyair.cn') {
    clientId = 'SFa3AZe1W4bGz1HjM4xMt5';
  }
  if (location.origin == 'http://localhost:3000') {
    clientId = 'SF1RAE3KAmVBGTTHRkAL87';
  }
  if (location.origin == 'http://192.168.20.39:3000') {
    clientId = 'SFxCEfF3igUkbZcL4ZV1qp';
  }
  const ACCOUNT_ENDPOINT = 'https://account.siliconflow.cn';
  const authUrl = `${ACCOUNT_ENDPOINT}/oauth?client_id=${clientId}`;
  const popup = window.open(authUrl, 'oauthPopup', 'width=600,height=600');

  if (popup && options?.popupNameData) {
    try {
      popup.name = JSON.stringify(options.popupNameData);
    } catch (error) {
      console.log('[openOAuthPopup] 设置 popup.name 失败，回退到 localStorage:', error);
    }
  }

  const handleMessage = async (event: MessageEvent) => {
    if (!event.data || typeof event.data !== 'object') return;

    const data = event.data;
    const secretKey = Array.isArray(data.data) ? data.data[0]?.secretKey : undefined;
    const isBindFlow = Boolean(options?.onBindSuccess);

    if (isBindFlow && (data.is_bind || data.bind_success)) {
      await options?.onBindSuccess?.(data);
      popup?.close();
      window.removeEventListener('message', handleMessage);
      return;
    }

    if (isBindFlow && data.code && data.code !== 20000) {
      await options?.onError?.(data);
      popup?.close();
      window.removeEventListener('message', handleMessage);
      return;
    }

    if (isBindFlow && secretKey !== undefined) {
      await options?.onError?.({ message: '绑定状态丢失，请重新绑定' });
      popup?.close();
      window.removeEventListener('message', handleMessage);
      return;
    }

    if (secretKey !== undefined) {
      setKey(secretKey);
      popup?.close();
      window.removeEventListener('message', handleMessage);
    }
  };
  window.addEventListener('message', handleMessage);
};
export const openOAuthPopupWx = async (setKey: (key: string) => void) => {
  const popup = window.open('', 'oauthPopup', 'width=600,height=600');
  if (!popup) {
    console.error('弹窗被浏览器拦截，请允许弹窗后重试');
    return;
  }

  const res = await clientFetch('/special/x/v1/auth2?provider=wechat');
  if (res && res.code === 20000 && res.data) {
    popup.location.href = res.data;
    const handleMessage = (event: MessageEvent) => {
      if (event.data.data?.['token'] !== undefined) {
        setKey(event.data.data['token']);
        popup.close();
        window.removeEventListener('message', handleMessage);
      }
    };
    window.addEventListener('message', handleMessage);
  } else {
    popup.close();
  }
};
