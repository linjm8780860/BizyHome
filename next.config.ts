// next.config.ts
import type { NextConfig } from 'next';
import { getEnvConfig } from './config/env.config.mjs';
import path from 'path';

// 获取环境配置
const envConfig = getEnvConfig();
import withPWA from 'next-pwa';

const shouldPreventSearchIndexing = envConfig.NEXT_PUBLIC_ENV !== 'production';
const noIndexHeader = {
  key: 'X-Robots-Tag',
  value: 'noindex, nofollow, noarchive',
};

const nextConfig: NextConfig = {
  output: 'standalone',
  assetPrefix: envConfig.CDN_URL || process.env.CDN_URL || '',
  images: {
    // domains: [
    //   'bizyair-prod.oss-cn-shanghai.aliyuncs.com',
    //   'bizyair-dev.oss-cn-shanghai.aliyuncs.com'
    // ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'bizyair-prod.oss-cn-shanghai.aliyuncs.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'bizyair-dev.oss-cn-shanghai.aliyuncs.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage-dev.bizyair.cn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.bizyair.cn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.aliyuncs.com', // 匹配所有子域名
      },
      {
        protocol: 'https',
        hostname: '**.bizyair.cn', // 匹配所有子域名
      },
      {
        protocol: 'https',
        hostname: '**.siliconflow.cn', // 标准模型图标域名
      },
      {
        protocol: 'https',
        hostname: 'siliconflow.cn',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.thirdwx.qlog',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: '**.thirdwx.qlog',
        pathname: '/**',
      },
    ],
  },
  reactStrictMode: true,
  transpilePackages: ['@acme/ui', 'lodash-es'],
  serverExternalPackages: ['sharp', 'onnxruntime-node'], // 替换为新的配置项
  async headers() {
    const headers: Awaited<ReturnType<NonNullable<NextConfig['headers']>>> = [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
          {
            key: 'Pragma',
            value: 'no-cache',
          },
          {
            key: 'Expires',
            value: '0',
          },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Access-Control-Expose-Headers',
            value: 'authorization',
          },
        ],
      },
    ];

    if (shouldPreventSearchIndexing) {
      headers.unshift({
        source: '/:path*',
        headers: [noIndexHeader],
      });
    }

    return headers;
  },
  webpack: (config, { isServer }) => {
    // 排除 WebSocket 服务相关依赖
    if (!isServer) {
      config.externals = config.externals || [];
      config.externals.push('ws');
    }

    // 添加自定义 loader
    config.module?.rules?.push({
      test: /\.node$/,
      use: 'node-loader',
    });

    // 全局替换 `next/image`：
    // 仅 GIF 走原生 <img>，其他仍走 next/image
    config.resolve = config.resolve || {};
    config.resolve.alias = config.resolve.alias || {};
    config.resolve.alias['next/image'] = path.resolve(
      __dirname,
      'src/components/common/SmartNextImage.tsx'
    );

    return config;
  },
  env: {
    ...envConfig, // 注入环境配置
    APP_VERSION: process.env.npm_package_version,
    BUILD_TIME: new Date().toISOString(),
  },
  // devServer 配置已移除，Next.js 15 不再支持此配置项
};

// PWA 配置 - 仅在生产环境中应用
const pwaConfig = withPWA({
  dest: 'public',
  register: false,
  skipWaiting: true,
  disable: process.env.NODE_ENV !== 'production',
  buildExcludes: [
    // 排除各种容易 404 的 manifests, 排除所有的 JS chunk 预缓存，彻底避免 CDN 不同步、方括号转义等引起的 404 导致整个 SW 崩溃,图片加速依然生效，且 JS 会走浏览器原生缓存
    /app-build-manifest\.json$/,
    /_buildManifest\.js$/,
    /_ssgManifest\.js$/,
    /.*\.js$/,
  ],
  runtimeCaching: [
    // 图片缓存 - 所有图片资源
    {
      urlPattern: /\/_next\/image\?url=.+/i,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'next-image-optimization',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 7 * 24 * 60 * 60, // 7天
        },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      urlPattern:
        /^https:\/\/(.*\.aliyuncs\.com|.*\.bizyair\.cn)\/.*(\.(png|jpg|jpeg|webp|gif|svg|avif)|(\.(mp4|webm|mov).*x-oss-process=)).*$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'images-v20260416', // 修改版本
        expiration: {
          maxEntries: 800,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30天
          purgeOnQuotaError: true,
        },
        cacheableResponse: { statuses: [200, 304] },
      },
    },
  ],
});

export default pwaConfig(nextConfig);
