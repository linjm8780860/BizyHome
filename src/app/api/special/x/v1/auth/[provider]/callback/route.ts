import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { apiClient } from '@/lib/apiClient';
import { encrypt } from '@/utils/encrypt';

export async function GET(request: NextRequest, context: any) {
  const url = new URL(request.url);
  const params = await context.params;
  const searchParams = url.searchParams;
  const provider = params?.provider as string;
  const code = searchParams.get('code');
  const isBind = searchParams.get('bind') === 'true';
  const userId = searchParams.get('userId') || searchParams.get('user_id');

  if (isBind) {
    // 三方绑定流程
    if (provider === 'siliconflow' || provider === 'siliconcloud') {
      if (!code) return Response.json({ status: false, message: 'code invalid' }, { status: 403 });

      const redirect_uri = searchParams.get('redirect_uri');
      const bodyData = {
        clientId: 'SFtNABXGEb5rZxogl8p3cM',
        secret: '4nM8rGQO5HYNaRgJbNkfvz1D81zKd4BBGWfTKpcp',
        code,
      };
      if (redirect_uri && redirect_uri == 'http://localhost:3000') {
        bodyData.clientId = 'SF1RAE3KAmVBGTTHRkAL87';
        bodyData.secret = 'tjBCvLTwX9Frt1rZoK9Dgwl5uwyQK5pEwDCLBryW';
      }
      if (redirect_uri && redirect_uri == 'https://uat87.bizyair.cn') {
        bodyData.clientId = 'SFa3AZe1W4bGz1HjM4xMt5';
        bodyData.secret = 'ElJGfepvvN58zpJseJvt5XnVal7SHyowtvnAQviE';
      }
      if (redirect_uri && redirect_uri == 'http://192.168.20.39:3000') {
        bodyData.clientId = 'SFxCEfF3igUkbZcL4ZV1qp';
        bodyData.secret = 'qJLLuhWXszy5GsWoMAklovKi1rJCtLA3OXJrcDAx';
      }

      const tokenFetch = await fetch('https://account.siliconflow.cn/api/open/oauth', {
        method: 'POST',
        body: JSON.stringify(bodyData),
        headers: { lang: 'zh' },
      });

      if (!tokenFetch.ok)
        return Response.json({ status: false, message: 'fetch error' }, { status: 500 });
      const tokenJson = await tokenFetch.json();
      const access_token = tokenJson.status ? tokenJson.data?.access_token : null;

      const apiKey = await fetch('https://cloud.siliconflow.cn/api/oauth/apikeys', {
        method: 'POST',
        headers: { Authorization: `token ${access_token}`, lang: 'zh' },
      });

      if (!apiKey.ok)
        return Response.json({ status: false, message: 'fetch api key error' }, { status: 500 });
      const apiKeysData = await apiKey.json();
      const secretKey = apiKeysData.data[0].secretKey;

      let bindUrlSearch = url.search;
      if (!bindUrlSearch.includes('user_id=')) {
        bindUrlSearch = bindUrlSearch.includes('?')
          ? `${bindUrlSearch}&user_id=${userId}&bind=true`
          : `?user_id=${userId}&bind=true`;
      }
      const bindUrlParams = new URLSearchParams(bindUrlSearch);
      bindUrlParams.set('code', secretKey);

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL?.replace('/x/v1', '')}${request.nextUrl.pathname.replace('/api/special', '').replace(/siliconflow|siliconcloud/, 'siliconcloud')}?${bindUrlParams.toString()}`,
        {
          headers: {
            Cookie: decodeURIComponent(request.headers.get('cookie') || '') || '',
            'Content-Type': 'application/json',
            lang: 'zh',
          },
        }
      );

      if (res.status !== 200) {
        const errorData = await res.json();
        return NextResponse.json(
          { status: false, message: errorData.message || res.statusText, statusCode: res.status },
          { status: res.status }
        );
      }
      return NextResponse.json({
        data: {
          code: 20000,
          message: '绑定成功',
          is_bind: true,
          bind_success: true,
          pre_auth_url: true,
        },
      });
    }

    // 其他三方绑定流程
    let bindUrlSearch = url.search;
    if (!bindUrlSearch.includes('user_id=')) {
      bindUrlSearch = bindUrlSearch.includes('?')
        ? `${bindUrlSearch}&user_id=${userId}&bind=true`
        : `?user_id=${userId}&bind=true`;
    }
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL?.replace(
        '/x/v1',
        ''
      )}${request.nextUrl.pathname.replace('/api/special', '').replace(/siliconflow|siliconcloud/, 'siliconcloud')}${bindUrlSearch}`,
      {
        headers: {
          Cookie: decodeURIComponent(request.headers.get('cookie') || '') || '',
          'Content-Type': 'application/json',
          lang: 'zh',
        },
      }
    );

    if (res.status !== 200) {
      let errorMessage = '';
      const errorData = await res.json();
      errorMessage = errorData.message || errorData.error || res.statusText || '';
      return NextResponse.json(
        {
          status: false,
          message: errorMessage,
          error: res.statusText,
          statusCode: res.status,
        },
        { status: res.status }
      );
    }
    return NextResponse.json({
      data: {
        code: 20000,
        message: '绑定成功',
        is_bind: true,
        bind_success: true,
        pre_auth_url: true, // 标记需要返回到之前的页面
      },
    });
  }
  if (provider === 'siliconflow' || provider === 'siliconcloud') {
    if (!code) {
      return Response.json({ status: false, message: 'code invalid' }, { status: 403 });
    }
    try {
      const redirect_uri = searchParams.get('redirect_uri');
      const bodyData = {
        clientId: 'SFtNABXGEb5rZxogl8p3cM',
        secret: '4nM8rGQO5HYNaRgJbNkfvz1D81zKd4BBGWfTKpcp',
        code,
      };
      if (redirect_uri && redirect_uri == 'http://localhost:3000') {
        bodyData.clientId = 'SF1RAE3KAmVBGTTHRkAL87';
        bodyData.secret = 'tjBCvLTwX9Frt1rZoK9Dgwl5uwyQK5pEwDCLBryW';
      }
      if (redirect_uri && redirect_uri == 'https://uat87.bizyair.cn') {
        bodyData.clientId = 'SFa3AZe1W4bGz1HjM4xMt5';
        bodyData.secret = 'ElJGfepvvN58zpJseJvt5XnVal7SHyowtvnAQviE';
      }
      if (redirect_uri && redirect_uri == 'http://192.168.20.39:3000') {
        bodyData.clientId = 'SFxCEfF3igUkbZcL4ZV1qp';
        bodyData.secret = 'qJLLuhWXszy5GsWoMAklovKi1rJCtLA3OXJrcDAx';
      }
      const tokenFetchStarted = Date.now();
      const tokenFetch = await fetch('https://account.siliconflow.cn/api/open/oauth', {
        method: 'POST',
        body: JSON.stringify(bodyData),
        headers: {
          lang: 'zh',
        },
      });

      // 只在错误时记录日志
      if (!tokenFetch.ok) {
        console.error('[OAUTH] token fetch failed', {
          timestamp: new Date().toISOString(),
          ok: tokenFetch.ok,
          status: tokenFetch.status,
          durationMs: Date.now() - tokenFetchStarted,
          url: 'https://account.siliconflow.cn/api/open/oauth',
        });
      }

      if (!tokenFetch.ok)
        return Response.json({ status: false, message: 'fetch error' }, { status: 500 });
      const tokenJson = await tokenFetch.json();
      const access_token = tokenJson.status ? tokenJson.data?.access_token : null;
      // uat  https://cloud-uat.siliconflow.cn
      // prod https://cloud.siliconflow.cn
      const apiKeyStarted = Date.now();
      const apiKey = await fetch('https://cloud.siliconflow.cn/api/oauth/apikeys', {
        method: 'POST',
        headers: {
          Authorization: `token ${access_token}`,
          lang: 'zh',
        },
      });
      // 只在错误时记录日志
      if (!apiKey.ok) {
        console.error('[OAUTH] api keys fetch failed', {
          timestamp: new Date().toISOString(),
          ok: apiKey.ok,
          status: apiKey.status,
          durationMs: Date.now() - apiKeyStarted,
          url: 'https://cloud.siliconflow.cn/api/oauth/apikeys',
        });
      }
      const apiKeysData = await apiKey.json();
      const secretKey = apiKeysData.data[0].secretKey;
      const encryptedSecretKey = encrypt(secretKey);
      apiClient.setApiKey(encryptedSecretKey);
      const callbackRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL?.replace(
          '/x/v1',
          ''
        )}${request.nextUrl.pathname.replace('/api/special', '').replace(/siliconflow|siliconcloud/, 'siliconcloud')}?code=${secretKey}`,
        {
          headers: {
            lang: 'zh',
          },
        }
      );
      const callbackResJson = await callbackRes.json();
      return Response.json({
        data: {
          code: 20000,
          message: 'Ok',
          data: [
            {
              secretKey: callbackResJson.data.token,
              secret_key_bizyair: secretKey,
            },
          ],
        },
      });
    } catch (error: any) {
      console.error('[OAUTH ERROR]', {
        timestamp: new Date().toISOString(),
        message: error?.message,
        name: error?.name,
        stack: error?.stack,
      });
      return Response.json({ status: false, message: 'fetch error' }, { status: 500 });
    }
  } else {
    // 获取原始响应
    const urlSearch = url.search;
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL?.replace(
        '/x/v1',
        ''
      )}${request.nextUrl.pathname.replace('/api/special', '')}${urlSearch}`,
      {
        headers: {
          Cookie: decodeURIComponent(request.headers.get('cookie') || '') || '',
          lang: 'zh',
        },
      }
    );

    // 检查内容类型
    const contentType = res.headers.get('content-type') || '';

    let responseData;
    // 获取set-cookie头
    const setCookieHeader = decodeURIComponent(res.headers.get('set-cookie') || '') || '';

    // 获取当前请求的所有cookie
    const cookieHeader = decodeURIComponent(request.headers.get('cookie') || '') || '';

    // 如果是JSON格式，解析JSON
    if (contentType.includes('application/json')) {
      responseData = await res.json();
    } else {
      // 否则作为文本处理
      const text = await res.text();
      responseData = {
        htmlContent: text.substring(0, 500) + '...', // 只返回HTML的前500个字符作为示例
      };
    }
    const secretKey = responseData.data?.secret_key;
    const encryptedSecretKey = encrypt(secretKey);
    apiClient.setApiKey(encryptedSecretKey);

    // 返回包含cookie信息的响应
    return NextResponse.json({
      data: responseData,
      status: res.status,
      statusText: res.statusText,
      cookies: {
        current: cookieHeader,
        setCookie: setCookieHeader,
      },
    });
  }
}
