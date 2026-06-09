declare module 'next-pwa' {
  import { NextConfig } from 'next';

  interface PWAOptions {
    dest?: string;
    register?: boolean;
    skipWaiting?: boolean;
    disable?: boolean;
    sw?: string;
    scope?: string;
    reloadOnOnline?: boolean;
    buildExcludes?: (string | RegExp)[];
    publicExcludes?: (string | RegExp)[];
    runtimeCaching?: Array<{
      urlPattern: RegExp | string | ((options: { url: URL; request: Request }) => boolean);
      handler: 'CacheFirst' | 'CacheOnly' | 'NetworkFirst' | 'NetworkOnly' | 'StaleWhileRevalidate';
      options?: {
        cacheName?: string;
        expiration?: {
          maxEntries?: number;
          maxAgeSeconds?: number;
          purgeOnQuotaError?: boolean;
        };
        cacheableResponse?: {
          statuses?: number[];
          headers?: Record<string, string>;
        };
        networkTimeoutSeconds?: number;
        plugins?: any[];
        matchOptions?: {
          ignoreSearch?: boolean;
          ignoreMethod?: boolean;
          ignoreVary?: boolean;
        };
      };
    }>;
  }

  function withPWA(options: PWAOptions): (config: NextConfig) => NextConfig;

  export default withPWA;
}
