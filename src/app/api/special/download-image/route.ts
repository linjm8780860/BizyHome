import { NextRequest, NextResponse } from 'next/server';

const MAX_CONTENT_LENGTH = 20 * 1024 * 1024; // 20MB
const DEFAULT_TIMEOUT_MS = 15000; // 15s

export async function POST(request: NextRequest) {
  try {
    const { imageUrl } = await request.json();

    if (!imageUrl) {
      return NextResponse.json({ error: '缺少图片URL' }, { status: 400 });
    }

    // 超时控制
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    const response = await fetch(imageUrl, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      return NextResponse.json(
        { error: `获取图片失败: ${response.status}` },
        { status: response.status }
      );
    }

    // 大小限制（如果上游提供 content-length）
    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (!Number.isNaN(contentLength) && contentLength > MAX_CONTENT_LENGTH) {
        return NextResponse.json({ error: '文件过大' }, { status: 413 });
      }
    }

    // 透传头并流式返回
    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const contentDisposition = `attachment; filename="image-${Date.now()}"`;

    return new NextResponse(response.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': contentDisposition,
        // 不设置 Content-Length 以便支持流式传输
      },
    });
  } catch (error: any) {
    const aborted = error?.name === 'AbortError';
    console.error('[DOWNLOAD IMAGE ERROR]', {
      timestamp: new Date().toISOString(),
      message: aborted ? '请求超时' : error?.message,
      name: error?.name,
      stack: error?.stack,
    });
    return NextResponse.json(
      { error: aborted ? '请求超时' : '图片下载失败' },
      { status: aborted ? 504 : 500 }
    );
  }
}
