export const PC_ONLY_ROUTES: readonly string[] = [
  '/comfy-ui',
  '/gift',
  '/modelzoo',
  '/modelzoo/:endpoint+', //模型API详情页
  '/notify',
  '/playground',
  '/price',
  // '/privacy-policy',
  '/publish',
  '/publish/model',
  '/publish/workflow',
  '/records',
  '/records/:requestId', //调用记录详情页
  '/workbench',
  '/invoice',
  '/account/authentication',
];

export const PC_ONLY_ROUTE_MAP: Record<string, true> = Object.fromEntries(
  PC_ONLY_ROUTES.filter(p => !p.includes(':')).map(p => [p, true])
);

function createPathMatcher(pattern: string): (path: string) => boolean {
  if (!pattern.includes(':')) return (path: string) => path === pattern;
  // 支持 :param+ (一个或多个segment) 和 :param (单个segment)
  // :param+ 前的 / 由 (?:/[^/]+)+ 消费，避免 /modelzoo/:endpoint+ 生成双斜杠匹配
  const regexStr = pattern
    .replace(/\/:[^/+]+\+/g, '(?:/[^/]+)+') // /:param+ → (?:/[^/]+)+ 匹配 /a/b/c
    .replace(/:[^/]+/g, '[^/]+'); // :param 匹配单个segment
  const regex = new RegExp('^' + regexStr + '$');
  return (path: string) => regex.test(path);
}

const pcMatchers = PC_ONLY_ROUTES.map(createPathMatcher);

export function isPcOnlyRoute(pathname: string): boolean {
  const path = pathname || '/';
  return pcMatchers.some(m => m(path));
}
