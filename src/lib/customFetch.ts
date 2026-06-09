import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

// 白名单 - 这些接口不需要进行 401 检查
const whiteList = new Set(['/x/v1/user/metadata', '/y/v1/wallet', '/x/v1/banner_display']);

// 获取host的函数
const getHost = () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) {
    return `${apiUrl}`;
  }
  return 'https://uat.bizyair.cn';
};

interface Options {
  method?: string;
  param?: any;
  body?: any;
  headers?: any;
  credentials?: RequestCredentials;
  type?: 'json' | 'stream';
  signal?: AbortSignal;
}

export async function customFetch(url: string, options?: Options): Promise<any> {
  const cookieStore = await cookies();
  options = options || {};
  options.method = options.method || 'GET';

  // 处理参数 - 支持数组参数
  if (options.param) {
    const urlParams = new URLSearchParams();
    for (const key in options.param) {
      if (options.param[key] != null && options.param[key] != undefined) {
        if (Array.isArray(options.param[key])) {
          // 如果是数组，为每个值添加同名参数
          for (const value of options.param[key]) {
            urlParams.append(key, String(value));
          }
        } else {
          // 如果不是数组，直接添加
          urlParams.append(key, String(options.param[key]));
        }
      }
    }
    url += `?${urlParams.toString()}`;
    delete options.param;
  }

  // 处理请求体
  if (options.body) {
    options.body = JSON.stringify(options.body);
  }

  options.credentials = 'include';
  options.headers = options.headers || {};

  // 设置 Content-Type
  if (options.body && !options.headers['Content-Type']) {
    options.headers['Content-Type'] = 'application/json';
  }

  // 获取并设置认证 token
  const authToken = cookieStore.get('auth_token')?.value;
  if (authToken) {
    options.headers['Authorization'] = `Bearer ${authToken}`;
  }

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

  const response = await fetch(`${host}${url}`, fetchOptions);

  // 处理 401 未授权
  if (response.status === 401) {
    if (whiteList.has(url)) {
      return {
        code: 401,
        message: '请先登录',
        data: null,
      } as any;
    }
    redirect('/pc/login');
  }

  // 处理 502/503 服务不可用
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
    return {
      code: response.status,
      message: errorMessage,
      data: null,
    } as any;
  }

  // 处理响应数据
  let data = null;
  if (options.type === 'stream') {
    data = response.body;
    return data;
  }

  // 检查响应是否成功
  if (response.ok) {
    data = await response.json();
  } else {
    try {
      data = await response.json();
    } catch {
      return {
        code: response.status,
        message: response.statusText || '请求失败',
        data: null,
      } as any;
    }
  }

  // 检查数据中的 401 错误码（不在白名单中的接口）
  if (!whiteList.has(url)) {
    if (data && data.code == '401') {
      redirect('/pc/login');
    }
    if (data && data.data && data.data.code == '401') {
      redirect('/pc/login');
    }
    if (data && data.data && data.data.error && data.data.error.code == '401') {
      redirect('/pc/login');
    }
  }

  // 检查业务错误码
  if (data.code != 20000 && data.code != 200) {
    // 如果是白名单接口且返回 401，直接返回数据
    if (data.code == '401' && whiteList.has(url)) {
      return data;
    }
    // 其他错误码抛出错误
    throw new Error(data.message || '请求失败，请稍后重试');
  }

  return data;
}
