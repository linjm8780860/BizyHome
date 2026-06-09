import { NextResponse } from 'next/server';

export async function GET() {
  // 从环境变量读取后端基础地址
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  const res = await fetch(`${apiBase}/x/v1/dict`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  const result = await res.json();
  const baseModels = (result.data?.base_models || []).map((item: any) => ({
    label: item.value,
    value: item.value,
  }));
  return NextResponse.json({
    code: 20000,
    data: baseModels,
  });
}
