import { NextRequest, NextResponse } from 'next/server';
import { uploadFormDataToOss } from '@/utils/imageToOssNode';

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

export async function POST(request: NextRequest) {
  try {
    // 检查 Content-Length（在读取前拦截超大请求）
    const contentLength = request.headers.get('content-length');
    if (contentLength) {
      const size = parseInt(contentLength, 10);
      if (size > MAX_FILE_SIZE) {
        console.warn(`⚠️ 拒绝超大上传请求: ${(size / 1024 / 1024).toFixed(2)}MB`);
        return NextResponse.json(
          {
            success: false,
            error: '文件过大',
            message: `请求大小 ${(size / 1024 / 1024).toFixed(2)}MB 超过 15MB 限制`,
            receivedSize: size,
            maxSize: MAX_FILE_SIZE,
          },
          {
            status: 413,
            headers: {
              Connection: 'close',
            },
          }
        );
      }
    }

    // 获取 cookie header 并处理认证
    const cookieHeader = request.headers.get('cookie');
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

    // 获取 FormData
    const formData = await request.formData();

    // 从 cookie 中提取 auth_token
    let authToken: string | undefined;
    if (finalCookieHeader) {
      const authTokenMatch = finalCookieHeader.match(/auth_token=([^;]+)/);
      if (authTokenMatch) {
        authToken = authTokenMatch[1];
      }
    }

    const ossResult = await uploadFormDataToOss(formData, authToken);

    // 返回 OSS 结果，格式与 ComfyUI 一致
    return NextResponse.json({
      success: true,
      data: {
        name: ossResult.name,
        subfolder: ossResult.subfolder,
        type: ossResult.type,
        object_key: ossResult.object_key,
        url: ossResult.name, // OSS URL 直接是 name
      },
    });
  } catch (error: any) {
    console.error('Upload image error:', error);
    return NextResponse.json(
      {
        success: false,
        error: '上传图片失败',
        message: error?.message || '未知错误',
      },
      { status: 500 }
    );
  }
}
