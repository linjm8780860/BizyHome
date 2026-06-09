import { cookies } from 'next/headers';
import { decrypt } from '@/lib/decode';

export interface SsrFetchError {
  status?: number;
  code?: number | string;
  message?: string;
}

export interface SsrFetchResult<T> {
  data: T | null;
  error?: SsrFetchError;
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://uat.bizyair.cn';
export const CLIENT_VERSION = process.env.NEXT_PUBLIC_CLIENT_VERSION || '1.0.0';
export const PRODUCTION_TEST = process.env.NEXT_PUBLIC_BIZYAIR_PRODUCTION_TEST;
export const DEFAULT_SSR_FETCH_TIMEOUT_MS = 10000;

interface SsrFetchOptions {
  scope?: string;
  fallbackErrorMessage?: string;
  timeoutMs?: number;
}

export async function getAuthHeader(logScope = 'ssr'): Promise<string | undefined> {
  const cookieStore = await cookies();
  const authToken = cookieStore.get('auth_token')?.value;
  if (!authToken) return undefined;
  if (authToken.startsWith('v4.public')) return `Bearer ${authToken}`;

  const decryptedToken = decrypt(authToken);
  if (!decryptedToken || decryptedToken instanceof Error || typeof decryptedToken !== 'string') {
    console.error(`[${logScope}] auth_token decrypt failed`, decryptedToken);
    return undefined;
  }

  return `Bearer ${decryptedToken}`;
}

export async function ssrFetch<T>(
  path: string,
  options: SsrFetchOptions = {}
): Promise<SsrFetchResult<T>> {
  const {
    scope = 'ssr',
    fallbackErrorMessage = '请求失败',
    timeoutMs = DEFAULT_SSR_FETCH_TIMEOUT_MS,
  } = options;

  const headers: HeadersInit = {
    'content-type': 'application/json',
    'x-bizyair-client-version': CLIENT_VERSION,
    'X-Client-Type': 'website',
    lang: 'zh',
  };
  const authHeader = await getAuthHeader(scope);
  if (authHeader) {
    headers.authorization = authHeader;
  }
  if (PRODUCTION_TEST) {
    headers['x-bizyair-production-test'] = PRODUCTION_TEST;
  }

  const controller = new AbortController();
  let didTimeout = false;
  const timeoutId =
    timeoutMs > 0
      ? setTimeout(() => {
          didTimeout = true;
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers,
      cache: 'no-store',
      signal: controller.signal,
    });
    let data: any = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      return {
        data: null,
        error: {
          status: response.status,
          code: data?.code,
          message: data?.message || data?.data?.message || response.statusText,
        },
      };
    }

    if (data?.code !== 20000 && data?.code !== 200) {
      return {
        data: null,
        error: {
          status: response.status,
          code: data?.code,
          message: data?.message || data?.data?.message,
        },
      };
    }

    return { data: data as T };
  } catch (error) {
    console.error(`[${scope}] server fetch failed`, error);
    if (didTimeout) {
      return {
        data: null,
        error: {
          status: 0,
          code: 'ETIMEDOUT',
          message: '请求超时，请稍后重试',
        },
      };
    }

    return {
      data: null,
      error: {
        status: 0,
        message: error instanceof Error ? error.message : fallbackErrorMessage,
      },
    };
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

export function stripMarkdown(value?: string) {
  if (!value) return '';

  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/[`*_~>#|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
