import { NextRequest } from 'next/server';

// ComfyUI 的 view 端点，用于获取图片（支持通道分离）
// const COMFY_VIEW_URL = 'https://comfy.bizyair.cn/api/view';
const COMFY_VIEW_URL = 'https://share.comfy.bizyair.cn/api/view';
// const COMFY_VIEW_URL = 'http://localhost:8188/api/view';
// const COMFY_VIEW_URL = 'https://fnzch9j9lr.fn.6scloud.com/api/view';
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // 获取参数
    const filename = searchParams.get('filename')?.trim() || '';
    const subfolder = searchParams.get('subfolder')?.trim() || '';
    const type = searchParams.get('type')?.trim() || 'input';
    const channel = searchParams.get('channel')?.trim() || ''; // rgb, a 或空

    if (!filename) {
      return new Response('Missing filename parameter', { status: 400 });
    }

    // 获取 cookie header 并处理认证
    const cookieHeader = req.headers.get('cookie');
    let finalCookieHeader = cookieHeader || '';

    // 如果没有 bizy_token 但有 auth_token，从 auth_token 提取并添加 bizy_token
    if (
      cookieHeader &&
      !cookieHeader.includes('bizy_token') &&
      cookieHeader.includes('auth_token')
    ) {
      const authTokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
      if (authTokenMatch) {
        finalCookieHeader = `${cookieHeader}; bizy_token=${authTokenMatch[1]}`;
      }
    }

    // 构建 ComfyUI view URL 的查询参数
    const comfyParams = new URLSearchParams({
      filename: filename,
      subfolder: subfolder,
      type: type,
    });

    // 如果有 channel 参数（rgb 或 a），添加到请求
    if (channel && (channel === 'rgb' || channel === 'a')) {
      comfyParams.set('channel', channel);
    }

    // 添加随机参数防止缓存
    comfyParams.set('rand', Math.random().toString());

    const targetUrl = `${COMFY_VIEW_URL}?${comfyParams.toString()}`;

    // 准备请求 headers（参考 upload-image 的方式）
    const headers: HeadersInit = {
      'User-Agent': 'Mozilla/5.0 BizyHome MaskEditor',
      Accept: 'image/*,*/*;q=0.8',
      'Accept-Encoding': 'identity',
      'comfy-user': '', // ComfyUI 需要这个 header
      // 'X-ComfyGateway-Proxy': '123', // 标记为通过网关代理访问
      // Authorization: 'Bearer sk-mnorvphiqmxeymfrgzwcglutegytdapysjriruqsoixbaram', // 协议要求的固定值
      // 'x-proxy-upstream-server': 'fd8bjsfwo8-comfyui.nsd1s6t1r3jrms73f3ltpg.svc.6scloud.local:8192',
    };

    // 转发处理后的 cookie（包含 bizy_token）
    if (finalCookieHeader) {
      headers['cookie'] = finalCookieHeader;
    }

    // 请求 ComfyUI 后端
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers,
      cache: 'no-store', // 禁止缓存
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('ComfyUI view error:', response.status, errorText);
      return new Response(`ComfyUI error: ${response.status} - ${errorText}`, {
        status: response.status,
      });
    }

    // 检查内容类型
    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    if (!contentType.toLowerCase().startsWith('image/')) {
      await response.body?.cancel();
      return new Response('Not an image', { status: 415 });
    }

    // 第一道防线：检查 Content-Length（在流式传输前）
    const contentLength = response.headers.get('content-length');
    if (contentLength) {
      const size = parseInt(contentLength, 10);
      if (size > MAX_FILE_SIZE) {
        await response.body?.cancel(); // 取消下载
        console.warn(`⚠️ 拒绝代理超大文件: ${filename}, ${(size / 1024 / 1024).toFixed(2)}MB`);
        return new Response(
          `文件过大: ${(size / 1024 / 1024).toFixed(2)}MB，最大允许 ${MAX_FILE_SIZE / 1024 / 1024}MB`,
          { status: 413 }
        );
      }
    }

    // 第二道防线：使用 TransformStream 监控实际传输大小
    let transferredBytes = 0;
    const monitoringStream = new TransformStream({
      transform(chunk, controller) {
        transferredBytes += chunk.byteLength;

        if (transferredBytes > MAX_FILE_SIZE) {
          console.error(`🚫 传输中超过大小限制: ${filename}, ${transferredBytes} bytes`);
          controller.error(new Error('文件传输超过大小限制'));
          return;
        }

        controller.enqueue(chunk);
      },
    });

    const monitoredBody = response.body?.pipeThrough(monitoringStream);

    // 返回图片流
    const responseHeaders = new Headers();
    responseHeaders.set('Content-Type', contentType);
    responseHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    responseHeaders.set('Pragma', 'no-cache');
    responseHeaders.set('Expires', '0');

    return new Response(monitoredBody, {
      status: 200,
      headers: responseHeaders,
    });
  } catch (error: any) {
    console.error('Image proxy error:', error);

    // 如果是大小限制错误，返回 413
    if (error.message?.includes('文件传输超过大小限制')) {
      return new Response(error.message, { status: 413 });
    }

    return new Response(`Proxy error: ${error?.message || 'Unknown error'}`, { status: 500 });
  }
}
