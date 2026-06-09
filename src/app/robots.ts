import type { MetadataRoute } from 'next';

const DEFAULT_SITE_URL = 'https://bizyair.cn';
const PRODUCTION_ENV = 'production';

const EXACT_DISALLOW_PATHS = [
  '/account/authentication',
  '/auth',
  '/claim-coupons',
  '/comfy-api',
  '/comfy-ui',
  '/input',
  '/invoice',
  '/login',
  '/notify',
  '/publish',
  '/records',
  '/search',
  '/tester-e7f3a9b2c8d14f6e85b1c0d3e9f8a123',
  '/user',
  '/workbench',
];

const PREFIX_DISALLOW_PATHS = [
  '/account/',
  '/auth/',
  '/comfy-api/',
  '/login/',
  '/publish/',
  '/records/',
  '/user/',
];

function getSiteUrl() {
  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || DEFAULT_SITE_URL;
  const normalizedSiteUrl = /^https?:\/\//i.test(rawSiteUrl) ? rawSiteUrl : `https://${rawSiteUrl}`;

  try {
    return new URL(normalizedSiteUrl).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

function isSearchIndexingAllowed() {
  const env = process.env.NEXT_PUBLIC_ENV || process.env.ENV;

  return env === PRODUCTION_ENV;
}

function getDisallowPaths() {
  // robots.txt is prefix-based, so exact page rules use "$" to avoid blocking
  // public paths such as /user-agreement and /userspace. Query variants need
  // their own prefix rule because "$" matches only the end of the URL.
  return [
    ...EXACT_DISALLOW_PATHS.map(path => `${path}$`),
    ...EXACT_DISALLOW_PATHS.map(path => `${path}?`),
    ...PREFIX_DISALLOW_PATHS,
  ];
}

const siteUrl = getSiteUrl();
const siteHost = new URL(siteUrl).host;

export default function robots(): MetadataRoute.Robots {
  if (!isSearchIndexingAllowed()) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      disallow: getDisallowPaths(),
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteHost,
  };
}
