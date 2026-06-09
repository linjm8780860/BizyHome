import Cookies from 'js-cookie';
import { showErrorToast, showToast } from '@/utils/toast';
import { debounce } from './utils';
import { useUiStore } from '@/store/uiStore';
import { eventManager } from '@/lib/eventManager';
import { errorCodeHandlers } from './errorCodeHandlers';

const witeList = [
  '/x/v1/user/metadata',
  '/y/v1/wallet',
  '/x/v1/banner_display',
  '/x/v1/userspace/',
  '/x/v1/userspace/{id}/bizy_models',
  // 标准模型列表页（无登录态）
  '/x/v1/modelzoo/tags',
  '/x/v1/modelzoo/categories',
  '/x/v1/modelzoo/list',
  '/x/v1/modelzoo/price_table/',
  '/x/v1/bizy_models/query/selected',
];
// 获取host的函数
const getHost = () => {
  return `${window.location.origin}/api`;
};

interface Options {
  method?: string;
  param?: any;
  body?: any;
  headers?: any;
  credentials?: RequestCredentials;
  type?: 'json' | 'stream';
  signal?: AbortSignal;
  skipServiceDownToast?: boolean;
  skipShowErrorToast?: boolean;
  skipErrorCodeHandler?: boolean;
}

export async function clientFetch(url: string, options?: Options): Promise<any> {
  options = options || {};
  options.method = options.method || 'GET';
  if (options.param) {
    const urlParams = new URLSearchParams();
    for (const key in options.param) {
      if (options.param[key] != null && options.param[key] != undefined) {
        if (Array.isArray(options.param[key])) {
          // 如果是数组，为每个值添加同名参数
          options.param[key].forEach((value: any) => {
            urlParams.append(key, String(value));
          });
        } else {
          // 如果不是数组，直接添加
          urlParams.append(key, String(options.param[key]));
        }
      }
    }
    if (urlParams.toString()) {
      url += `?${urlParams.toString()}`;
    }
    delete options.param;
  }
  if (options.body) {
    options.body = JSON.stringify(options.body);
  }
  options.credentials = options?.credentials || 'include';
  options.headers = options.headers || {};
  const authToken = Cookies.get('auth_token');
  if (authToken) {
    options.headers['Authorization'] = `Bearer ${authToken}`;
  }
  const toLogin = () => {
    if (sessionStorage.getItem('beforeChangePreviousPage')) {
      sessionStorage.setItem(
        'previousPage',
        sessionStorage.getItem('beforeChangePreviousPage') as string
      );
      sessionStorage.removeItem('beforeChangePreviousPage');
    } else {
      sessionStorage.setItem('previousPage', window.location.href);
    }
    if (witeList.some(item => url.includes(item))) {
      return;
    }
    if (location.host.search('bizyair') != -1) {
      Cookies.remove('auth_token', {
        domain: '.bizyair.cn',
      });
      Cookies.remove('auth_token');
    } else {
      Cookies.remove('auth_token');
    }
    eventManager.emit('user:logout');
    useUiStore.getState().openLoginDialog();
    // setTimeout(() => {
    //   const currentPath = window.location.pathname;
    //   // 如果当前在首页，直接打开登录框
    //   if (currentPath === '/' || currentPath === '/home') {
    //     useUiStore.getState().openLoginDialog();
    //   } else {
    //     // 否则跳转到首页并标记需要打开登录框
    //     window.location.href = '/home?openLogin=true';
    //   }
    // }, 1);
  };

  // 使用getHost函数
  const host = getHost();

  // 创建fetch选项对象，只包含fetch API支持的选项
  const fetchOptions: RequestInit = {
    method: options.method,
    headers: options.headers,
    body: options.body,
    credentials: options.credentials,
    signal: options.signal,
  };
  // "100,200"
  const response = await fetch(`${host}${url}`, fetchOptions);
  const xGrantCoinNum = response.headers.get('X-Grant-Coin-Num');
  if (xGrantCoinNum && xGrantCoinNum.includes(',')) {
    const [coinNum1, coinNum2] = xGrantCoinNum.split(',');
    let template = '';
    if (coinNum1 && coinNum1 != '0') {
      template = `今日登录获得${coinNum1}银币`;
    }
    if (coinNum2 && coinNum2 != '0') {
      template += `，${coinNum2}金币`;
    }
    showToast({
      title: template,
      duration: 3000,
      className: 'bg-[#6e29f6] text-white border-[#6e29f6]',
    });
  }
  const xAuthGrantCoinNum = response.headers.get('X-Auth-Grant-Coin-Num');
  if (xAuthGrantCoinNum && xAuthGrantCoinNum.includes(',')) {
    const [giftNum, chargeNum] = xAuthGrantCoinNum.split(',');
    let authTemplate = '首次实名认证获得';
    if (giftNum && giftNum != '0') {
      authTemplate += `${giftNum}银币`;
    }
    if (chargeNum && chargeNum != '0') {
      if (giftNum && giftNum != '0') {
        authTemplate += '，';
      }
      authTemplate += `${chargeNum}金币`;
    }
    showToast({
      title: authTemplate,
      duration: 3000,
      className: 'bg-[#6e29f6] text-white border-[#6e29f6]',
    });
  }
  if (response.status === 401) {
    toLogin();
    return {
      code: 401,
      message: '请先登录',
      data: null,
    } as any;
  }
  if (response.status === 502 || response.status === 503) {
    let parsedBody: any = null;
    let textBody: string | null = null;
    try {
      parsedBody = await response.clone().json();
    } catch {
      textBody = await response.clone().text();
    }
    const errorMessage =
      (parsedBody?.message || parsedBody?.data?.message || textBody || '').toString().trim() ||
      '服务开小差了，请稍后重试。';
    if (options.skipServiceDownToast) {
      if (!options.skipShowErrorToast) {
        showErrorToast(errorMessage);
      }
      return { code: response.status, message: errorMessage, data: null } as any;
    } else {
      showErrorToast('服务开小差了，请稍后重试。');
      return;
    }
  }

  let data = null;
  if (options.type === 'stream') {
    data = response.body;
  } else {
    data = await response.json();
  }

  if (!witeList.some(item => url.includes(item))) {
    if (data && data.code == '401') {
      toLogin();
    }
    if (data && data.data && data.data.code == '401') {
      toLogin();
    }
    if (data && data.data && data.data.error && data.data.error.code == '401') {
      toLogin();
    }
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (data.code != 20000 && data.code != 200) {
    if (!options?.skipErrorCodeHandler) {
      const handler = errorCodeHandlers[data.code];
      if (handler) {
        handler(data);
      }
    }

    if (data.code == '401' && witeList.some(item => url.includes(item))) {
      return;
    }
    debounce(() => {
      if (!options?.skipShowErrorToast) {
        showErrorToast(data.message || '请求失败，请稍后重试');
      }
    }, 400)();
    const error = new Error(data.message || '请求失败，请稍后重试') as Error & {
      code?: number | string;
      payload?: any;
    };
    error.code = data.code;
    error.payload = data;
    throw error;
  }
  return data;
}
