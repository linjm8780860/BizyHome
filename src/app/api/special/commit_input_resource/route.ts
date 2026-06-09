import { NextResponse } from 'next/server';
import { apiClient } from '@/lib/apiClient';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const authorization = request.headers.get('Authorization') as string;
    apiClient.setApiKey(authorization);
    const data = await apiClient.commitInputResource(body);
    return NextResponse.json(data.data);
  } catch (error: any) {
    console.error('Commit input resource error:', error);
    return NextResponse.json(
      {
        success: false,
        error: '提交资源失败',
        message: error?.message || '未知错误',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  apiClient.setApiKey(request.headers.get('Authorization') as string);
  const { searchParams } = new URL(request.url);
  const urlArg = searchParams.get('url');
  const ext = searchParams.get('ext');
  const current = searchParams.get('current');
  const pageSize = searchParams.get('page_size');

  const data = await apiClient.getInputResource(
    urlArg as string,
    ext as string,
    parseInt(current as string),
    parseInt(pageSize as string)
  );
  return new NextResponse(JSON.stringify({ code: 20000, data }), {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Content-Type': 'application/json',
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
