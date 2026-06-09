import { NextResponse } from 'next/server';
import { apiClient } from '@/lib/apiClient';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  apiClient.setApiKey(request.headers.get('Authorization') as string);
  const filename = searchParams.get('file_name');
  const fileType = searchParams.get('file_type');
  const res = await apiClient.getUploadToken(filename as string, fileType as string);

  return new NextResponse(JSON.stringify({ code: 20000, data: res.data }), {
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
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
