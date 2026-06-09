import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/x/v1/auth/plugin_tmp_token`, {
    method: 'POST',
    headers: {
      authorization: authHeader || '',
    },
  });
  return NextResponse.json(await res.json());
}
