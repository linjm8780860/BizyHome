// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from '@/lib/decode';
import { isPcOnlyRoute } from '@/lib/routeMaps';
import { whiteUrls } from '@/constants/whiteList';

const CLIENT_VERSION = process.env.NEXT_PUBLIC_CLIENT_VERSION || '1.0.0';
const BIZYAIR_PRODUCTION_TEST = process.env.NEXT_PUBLIC_BIZYAIR_PRODUCTION_TEST;

const setCookieCache = new Set<string>();

// 检查URL是否在白名单中
function isInWhiteList(url: string): boolean {
  return whiteUrls.some(whiteUrl => {
    if (whiteUrl.includes('{id}')) {
      const pattern = whiteUrl.replace('{id}', '[^/]+');
      return new RegExp(pattern).test(url);
    }
    return url.includes(whiteUrl);
  });
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = url.pathname;

  // API 请求拦截和转发
  if (
    pathname.startsWith('/api') &&
    !pathname.includes('special') &&
    !pathname.includes('health')
  ) {
    try {
      const targetUrl = `${process.env.NEXT_PUBLIC_API_URL}${pathname.replace('/api', '')}${url.search}`;

      const headers: HeadersInit = {
        'content-type': 'application/json',
        'x-bizyair-client-version': CLIENT_VERSION,
        'X-Client-Type': 'website',
        lang: 'zh',
      };

      const importantHeaders = [
        'accept',
        'accept-language',
        'cache-control',
        'pragma',
        'sec-fetch-dest',
        'sec-fetch-mode',
        'sec-fetch-site',
        'user-agent',
      ];
      importantHeaders.forEach(headerName => {
        const value = request.headers.get(headerName);
        if (value) {
          headers[headerName] = value;
        }
      });

      const cookieValue = request.headers.get('cookie');
      if (cookieValue) {
        headers['cookie'] = cookieValue;
      }

      // 处理认证 token
      const authorization = request.headers.get('Authorization');
      if (authorization) {
        if (authorization.includes('v4.public')) {
          headers['authorization'] = authorization;
        } else {
          try {
            const decryptedToken = decrypt(authorization.replace('Bearer ', ''));
            if (!isInWhiteList(pathname)) {
              if (decryptedToken instanceof Error) {
                return new NextResponse(
                  JSON.stringify({
                    error: 'UNAUTHORIZED',
                    code: '401',
                    message: '无效token',
                  })
                );
              }
            }
            headers['authorization'] = `Bearer ${decryptedToken as string}`;

            // 生产测试环境标记
            if (BIZYAIR_PRODUCTION_TEST) {
              headers['x-bizyair-production-test'] = BIZYAIR_PRODUCTION_TEST;
            }
          } catch (error) {
            console.error('Token decryption failed:', error);
            // 如果解密失败且不在白名单中，返回 401
          }
        }
      } else {
        console.log('没有token');
        console.log(pathname);

        // 没有 token，检查是否在白名单中
        if (!isInWhiteList(pathname)) {
          return new NextResponse(
            JSON.stringify({
              error: 'UNAUTHORIZED',
              code: '401',
              message: '缺少认证信息',
            }),
            {
              status: 401,
              headers: { 'content-type': 'application/json' },
            }
          );
        }
      }

      const init: RequestInit = { method: request.method, headers };
      if (request.method.toUpperCase() !== 'GET' && request.method.toUpperCase() !== 'HEAD') {
        init.body = request.body as any;
      }
      const response = await fetch(targetUrl, init);
      // 准备响应头（保持原始编码与类型，避免重新编码导致的 CPU 开销）
      // 先复制所有原始响应头

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });
      const containerHostname = process.env.HOSTNAME;
      if (containerHostname && /^[a-f0-9]{12}$/.test(containerHostname)) {
        if (!setCookieCache.has('BACKEND_SERVER')) {
          responseHeaders['Set-Cookie'] = `BACKEND_SERVER=${containerHostname}; Path=/`;
          setCookieCache.add('BACKEND_SERVER');
        }
      }

      responseHeaders['content-type'] =
        response.headers.get('content-type') || 'application/octet-stream';
      responseHeaders['content-encoding'] = response.headers.get('content-encoding') || '';

      // 流式转发上游响应，避免将大文件加载进内存
      return new NextResponse(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (error: any) {
      console.error('[API PROXY ERROR]', {
        timestamp: new Date().toISOString(),
        message: error?.message,
        name: error?.name,
        stack: error?.stack,
        method: request.method,
        url: request.nextUrl?.href,
      });
      return new NextResponse(
        JSON.stringify({
          error: 'Proxy request failed',
          message: error.message,
        }),
        {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }
      );
    }
  }

  if (pathname.startsWith('/comfy-api')) {
    try {
      // 构建目标 URL
      const targetUrl = `${process.env.NEXT_PUBLIC_COMFY_URL}${pathname.replace('/comfy-api', '')}${url.search}`;

      // 基础 headers
      const headers: HeadersInit = {
        'content-type': 'application/json',
        'x-bizyair-client-version': CLIENT_VERSION,
        'X-Client-Type': 'website',
        lang: 'zh',
      };

      // 复制一些重要的原始请求头
      const importantHeaders = [
        'accept',
        'accept-language',
        'cache-control',
        'pragma',
        'sec-fetch-dest',
        'sec-fetch-mode',
        'sec-fetch-site',
        'user-agent',
      ];
      importantHeaders.forEach(headerName => {
        const value = request.headers.get(headerName);
        if (value) {
          headers[headerName] = value;
        }
      });

      // 复制 Cookie（如果存在）
      const cookieValue = request.headers.get('cookie');
      if (cookieValue) {
        headers['cookie'] = cookieValue;
      }

      // 处理认证 token
      const authorization = request.headers.get('Authorization');
      if (authorization) {
        headers['authorization'] = authorization.replace('Bearer ', '');
      }

      const init: RequestInit = { method: request.method, headers };
      if (request.method.toUpperCase() !== 'GET' && request.method.toUpperCase() !== 'HEAD') {
        init.body = request.body as any;
      }
      const response = await fetch(targetUrl, init);

      // 准备响应头（保持原始编码与类型，避免重新编码导致的 CPU 开销）
      // 先复制所有原始响应头
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      // 然后设置/覆盖 content-type 和 content-encoding
      responseHeaders['content-type'] =
        response.headers.get('content-type') || 'application/octet-stream';
      responseHeaders['content-encoding'] = response.headers.get('content-encoding') || '';

      // 流式转发上游响应，避免将大文件加载进内存
      return new NextResponse(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (error: any) {
      console.error('[COMFY PROXY ERROR]', {
        timestamp: new Date().toISOString(),
        message: error?.message,
        name: error?.name,
        stack: error?.stack,
        method: request.method,
        url: request.nextUrl?.href,
      });
      return new NextResponse(
        JSON.stringify({
          error: 'Proxy request failed',
          message: error.message,
        }),
        {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }
      );
    }
  }

  const userAgent = request.headers.get('user-agent') || '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);

  if (
    (pathname.startsWith('/pc/') && pathname !== '/pc/' && pathname !== '/pc') ||
    (pathname.startsWith('/wap/') && pathname !== '/wap/' && pathname !== '/wap')
  ) {
    // 只有对具体页面才进行重定向，例如/pc/home -> /home
    const newPath = pathname.replace(/^\/(pc|wap)/, '');
    if (newPath && newPath !== '/') {
      url.pathname = newPath;
      return NextResponse.redirect(url);
    }
  }

  const MAINTENANCE_MODE = process.env.NEXT_PUBLIC_MAINTENANCE_MODE === 'true';
  if (
    MAINTENANCE_MODE &&
    pathname !== '/maintenance.html' &&
    !pathname.startsWith('/_next') &&
    !pathname.startsWith('/api') &&
    !pathname.match(/\.(ico|png|jpg|jpeg|svg|gif|webp|css|js|json|txt|html)$/i)
  ) {
    const maintenanceUrl = request.nextUrl.clone();
    maintenanceUrl.pathname = '/maintenance.html';
    return NextResponse.rewrite(maintenanceUrl);
  }

  // 处理常规路径访问
  // 排除 /connect 路径，让它直接作为 API 路由处理
  if (
    !pathname.startsWith('/_next') &&
    !pathname.startsWith('/api') &&
    !pathname.startsWith('/connect') &&
    !pathname.includes('.')
  ) {
    // 移动端访问且为PC独有路径：重写到移动端提示页
    if (isMobile && isPcOnlyRoute(pathname === '' ? '/' : pathname)) {
      const tipUrl = request.nextUrl.clone();
      tipUrl.pathname = '/wap/pc-only';
      tipUrl.searchParams.set('from', pathname || '/');
      return NextResponse.rewrite(tipUrl);
    }
    // 根据设备类型内部重写URL，但不改变地址栏
    const internalUrl = request.nextUrl.clone();
    if (isMobile) {
      internalUrl.pathname = `/wap${pathname === '/' ? '' : pathname}`;
    } else {
      internalUrl.pathname = `/pc${pathname === '/' ? '' : pathname}`;
    }
    return NextResponse.rewrite(internalUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * 匹配所有路径，但排除:
     * - api路由 (/api/*)
     * - 静态文件 (如 /static/*)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
