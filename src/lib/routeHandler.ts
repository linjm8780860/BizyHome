import { NextRequest, NextResponse } from 'next/server';
import { apiClient } from '@/lib/apiClient';
import { handleError, AppError } from './errorHandler';

export type RouteHandler = (req: NextRequest, context: any) => Promise<NextResponse>;

/**
 * 创建成功响应
 * @param data 响应数据
 */
export function createResponse(data: any, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      timestamp: Date.now(),
    },
    { status }
  );
}

/**
 * 创建错误响应
 * @param message 错误消息
 * @param code 错误代码
 * @param details 错误详情
 * @param status HTTP状态码
 */
export function createErrorResponse(
  message: string,
  code: number | string = 'UNKNOWN_ERROR',
  details?: any,
  status = 500
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        details,
      },
    },
    { status }
  );
}

/**
 * 处理API的实际响应，保持一致的错误处理
 * @param response API客户端返回的响应
 */
export function handleApiResponse(response: any) {
  if (!response.success || response.error) {
    return createErrorResponse(
      response.error?.any || response.error?.message || '请求失败',
      response.error?.code || 500,
      response.error,
      500
    );
  }

  return createResponse(response.data?.data || response.data || null);
}

/**
 * 为API路由添加认证和错误处理
 * @param handler 路由处理函数
 */
export function withAuth(handler: RouteHandler): RouteHandler {
  return async (req: NextRequest, context: any) => {
    try {
      // 从请求头中获取认证信息并设置到apiClient
      const authorization = req.headers.get('Authorization') || '';
      apiClient.setApiKey(authorization);

      // 执行处理函数
      return await handler(req, context);
    } catch (error) {
      console.error('API请求处理错误:', error);

      // 使用现有的错误处理机制
      if (error instanceof AppError) {
        return handleError(error);
      }

      // 处理其他错误
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : '服务器内部错误',
          },
        },
        { status: 500 }
      );
    }
  };
}

/**
 * 从API响应中提取数组数据
 * @param response apiClient返回的响应
 */
export function extractArrayData(response: any): any[] {
  console.log(response, 'response');

  // if (!response.success || response.error) {
  //   throw new AppError(
  //     'API_REQUEST_FAILED',
  //     500,
  //     response.error?.message || '请求失败',
  //     response.error
  //   );
  // }

  //   let data = response.data?.data || response.data || [];

  return response.data?.data || response.data || [];
}
