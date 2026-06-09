import { NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const isBizyAirQuery = url.searchParams.get('isBizyAir');
    const requestBody = await request.json();
    let workflowData: any;
    if (typeof requestBody === 'string') {
      workflowData = JSON.parse(requestBody);
    } else {
      workflowData = requestBody;
    }
    // 解析 isBizyAir 参数
    const comfy2bizyair = isBizyAirQuery === 'true' || isBizyAirQuery === '1';
    workflowData.comfy2bizyair = comfy2bizyair;
    const iframeSrc = request.headers.get('X-Iframe-Src') || '';
    const baseUrl = iframeSrc ? new URL(iframeSrc).origin : 'https://comfy.bizyair.cn';
    const comfyUrl = `${baseUrl}/bizyair/node_converter`;
    const response = await axios.post(comfyUrl, workflowData, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    return NextResponse.json({
      code: 20000,
      data: response.data,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        code: 500,
        message: '转换失败: ' + (error.response?.data?.message || error.message),
        error: true,
      },
      { status: 500 }
    );
  }
}
