import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
// import { cookies } from 'next/headers'
// import { headers } from 'next/headers'

export async function GET(request: NextRequest) {
  const targetUrl = `${process.env.NEXT_PUBLIC_API_URL}/x/v1/auth/${request.nextUrl.searchParams.get('provider')}`;
  // 获取目标URL的响应
  const targetResponse = await fetch(targetUrl, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Cookie: request.headers.get('cookie') || '',
      Accept: 'application/json',
      'User-Agent': 'Next.js',
    },
    redirect: 'manual', // 手动处理重定向
  });

  // 获取响应中的 set-cookie 头
  const cookieHeader = decodeURIComponent(targetResponse.headers.get('set-cookie') || '');

  // 获取HTML内容
  const htmlText = await targetResponse.text();
  // 从HTML中提取a标签的href
  const hrefMatch = htmlText.match(/<a[^>]*href=["']([^"']*)["'][^>]*>/i);
  let href = hrefMatch ? hrefMatch[1] : '';

  // 去除HTML转义符
  if (href) {
    href = href
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  if (href) {
    // 如果找到href，直接返回重定向响应
    const response = NextResponse.redirect(href);
    // 处理cookies
    if (cookieHeader) {
      // 解析set-cookie头并设置到响应中
      const cookiesArray = cookieHeader.split(/,(?=[^;]+=[^;]+)/);
      cookiesArray.forEach(cookie => {
        // 匹配cookie名称和值
        const cookieMatch = cookie.match(/^([^=]+)=([^;]+)/);
        if (cookieMatch) {
          const name = cookieMatch[1].trim();
          const value = decodeURIComponent(cookieMatch[2].trim());

          if (name && value) {
            // 同时设置到响应头中
            response.cookies.set(name, value);

            // 如果cookie有其他属性（如path, expires等），可以在这里处理
            const cookieOptions = {} as any;

            // 提取其他cookie属性
            const cookieAttributes = cookie.substring(cookieMatch[0].length);
            // 处理Path
            const pathMatch = cookieAttributes.match(/;\s*Path=([^;]+)/);
            if (pathMatch) cookieOptions.path = pathMatch[1];

            // 处理Domain
            const domainMatch = cookieAttributes.match(/;\s*Domain=([^;]+)/);
            if (domainMatch) cookieOptions.domain = domainMatch[1];

            // 处理Expires
            const expiresMatch = cookieAttributes.match(/;\s*Expires=([^;]+)/);
            if (expiresMatch) cookieOptions.expires = new Date(expiresMatch[1]);

            // 处理Max-Age
            const maxAgeMatch = cookieAttributes.match(/;\s*Max-Age=([^;]+)/);
            if (maxAgeMatch) cookieOptions.maxAge = parseInt(maxAgeMatch[1]);

            // 处理Secure标志
            if (cookieAttributes.includes('; Secure')) cookieOptions.secure = true;

            // 处理HttpOnly标志
            if (cookieAttributes.includes('; HttpOnly')) cookieOptions.httpOnly = true;

            // 处理SameSite
            const sameSiteMatch = cookieAttributes.match(/;\s*SameSite=([^;]+)/);
            if (sameSiteMatch) cookieOptions.sameSite = sameSiteMatch[1].toLowerCase();

            // 使用提取的属性重新设置cookie
            if (Object.keys(cookieOptions).length > 0) {
              response.cookies.set(name, decodeURIComponent(value), cookieOptions);
            }
          }
        }
      });
    }

    return response;
  } else {
    // 如果没有找到href，返回原始内容
    const response = new NextResponse(htmlText, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });

    // 处理cookies
    if (cookieHeader) {
      // 解析set-cookie头并设置到响应中
      const cookiesArray = cookieHeader.split(/,(?=[^;]+=[^;]+)/);
      cookiesArray.forEach(cookie => {
        // 匹配cookie名称和值
        const cookieMatch = cookie.match(/^([^=]+)=([^;]+)/);
        if (cookieMatch) {
          const name = cookieMatch[1].trim();
          const value = decodeURIComponent(cookieMatch[2].trim());

          if (name && value) {
            // 同时设置到响应头中
            response.cookies.set(name, value);

            // 如果cookie有其他属性（如path, expires等），可以在这里处理
            const cookieOptions = {} as any;

            // 提取其他cookie属性
            const cookieAttributes = cookie.substring(cookieMatch[0].length);
            // 处理Path
            const pathMatch = cookieAttributes.match(/;\s*Path=([^;]+)/);
            if (pathMatch) cookieOptions.path = pathMatch[1];

            // 处理Domain
            const domainMatch = cookieAttributes.match(/;\s*Domain=([^;]+)/);
            if (domainMatch) cookieOptions.domain = domainMatch[1];

            // 处理Expires
            const expiresMatch = cookieAttributes.match(/;\s*Expires=([^;]+)/);
            if (expiresMatch) cookieOptions.expires = new Date(expiresMatch[1]);

            // 处理Max-Age
            const maxAgeMatch = cookieAttributes.match(/;\s*Max-Age=([^;]+)/);
            if (maxAgeMatch) cookieOptions.maxAge = parseInt(maxAgeMatch[1]);

            // 处理Secure标志
            if (cookieAttributes.includes('; Secure')) cookieOptions.secure = true;

            // 处理HttpOnly标志
            if (cookieAttributes.includes('; HttpOnly')) cookieOptions.httpOnly = true;

            // 处理SameSite
            const sameSiteMatch = cookieAttributes.match(/;\s*SameSite=([^;]+)/);
            if (sameSiteMatch) cookieOptions.sameSite = sameSiteMatch[1].toLowerCase();

            // 使用提取的属性重新设置cookie
            if (Object.keys(cookieOptions).length > 0) {
              response.cookies.set(name, decodeURIComponent(value), cookieOptions);
            }
          }
        }
      });
    }

    return response;
  }
}
