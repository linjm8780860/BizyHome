import { NextResponse } from 'next/server';
// import axios from 'axios'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');
  // const jsonResponse = await
  const res = await fetch(url as string);
  const resData = await res.json();
  if (resData) {
    return NextResponse.json({
      code: 20000,
      data: resData,
    });
  } else {
    return NextResponse.json(
      {
        code: 500,
        message: '获取工作流JSON失败',
      },
      { status: 500 }
    );
  }
}
