import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ALLOWED_ORIGINS = new Set<string>([
  'https://comfy.bizyair.cn',
  'http://localhost:8188',
  'https://uat87-comfy.bizyair.cn',
]);

function buildCorsHeaders(request: Request) {
  const origin = request.headers.get('origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : '';

  const headers = new Headers({
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Access-Control-Allow-Credentials': 'true',
    Vary: 'Origin',
  });

  if (allowOrigin) {
    headers.set('Access-Control-Allow-Origin', allowOrigin);
  }

  return headers;
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const t = searchParams.get('t');
  const cookieStore = await cookies();
  const cookie = cookieStore.get('abtest')?.value;
  let ossUrl = `https://storage.bizyair.cn/config/comfyagent_node_config.json?t=${t}`;
  if (cookie && cookie === 'bza-849c108f-3d91-4600-ae04-65e6d0bc1345') {
    ossUrl = `https://storage.bizyair.cn/config/comfyagent_node_config_grayscale.json?t=${t}`;
  }
  const res = await fetch(ossUrl);
  const data = await res.json();
  if (data) {
    return NextResponse.json(
      {
        code: 20000,
        data,
      },
      { headers: buildCorsHeaders(request) }
    );
  } else {
    return NextResponse.json(
      {
        code: 500,
        message: '获取ComfyAgent节点配置失败',
      },
      { status: 500, headers: buildCorsHeaders(request) }
    );
  }
}
