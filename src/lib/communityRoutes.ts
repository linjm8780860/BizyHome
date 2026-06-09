export type CommunitySection = 'app' | 'models' | 'workflows' | 'mcp';
export type CommunityContentSection = CommunitySection | 'publicity' | 'my';

export const COMMUNITY_ROUTES: Record<CommunitySection, string> = {
  app: '/community/app',
  models: '/community/models',
  workflows: '/community/workflows',
  mcp: '/community/mcp',
};

export const COMMUNITY_MENU_PATH_ROUTES: Record<string, string> = {
  app: COMMUNITY_ROUTES.app,
  models: COMMUNITY_ROUTES.models,
  publicity: COMMUNITY_ROUTES.workflows,
  workflows: COMMUNITY_ROUTES.workflows,
  mcp: COMMUNITY_ROUTES.mcp,
};

const LEGACY_PUBLIC_PATH_TO_SECTION: Record<string, CommunitySection> = {
  app: 'app',
  models: 'models',
  publicity: 'workflows',
  workflows: 'workflows',
  mcp: 'mcp',
};

const VALID_CONTENT_SECTIONS = new Set<CommunityContentSection>([
  'app',
  'models',
  'workflows',
  'mcp',
  'publicity',
  'my',
]);

// CommunityContentSection 中存在但没有独立路径页的 path，仍以 query 形式驻留在 /community。
// 当前只有 'my'，渲染 <Mine />。
const PATHS_WITHOUT_DEDICATED_ROUTE = new Set<string>(
  Array.from(VALID_CONTENT_SECTIONS).filter(p => !(p in LEGACY_PUBLIC_PATH_TO_SECTION))
);

export function normalizeCommunitySection(path?: string | null): CommunitySection {
  return path && path in LEGACY_PUBLIC_PATH_TO_SECTION
    ? LEGACY_PUBLIC_PATH_TO_SECTION[path]
    : 'app';
}

export function normalizeCommunityContentSection(path?: string | null): CommunityContentSection {
  return path && VALID_CONTENT_SECTIONS.has(path as CommunityContentSection)
    ? (path as CommunityContentSection)
    : 'app';
}

export function getLegacyCommunityRedirectPath(
  path?: string | null,
  isOfficial?: string | null
): string | null {
  if (!path) return COMMUNITY_ROUTES.app;

  if (PATHS_WITHOUT_DEDICATED_ROUTE.has(path)) {
    return null;
  }

  if (path === 'publicity' && (isOfficial === '1' || isOfficial === 'y')) {
    return null;
  }

  const section = LEGACY_PUBLIC_PATH_TO_SECTION[path];
  return section ? COMMUNITY_ROUTES[section] : null;
}

const SECTION_PATH_PREFIXES: Array<readonly [CommunitySection, readonly string[]]> = [
  ['app', ['/community/app']],
  ['models', ['/community/models']],
  ['workflows', ['/community/workflows', '/community/publicity']],
  ['mcp', ['/community/mcp']],
];

function normalizeCommunityPathname(pathname?: string | null): string {
  return pathname?.replace(/^\/(?:pc|wap)(?=\/|$)/, '').replace(/\/$/, '') || '/';
}

export function getCommunitySectionFromPathname(pathname?: string | null): CommunitySection | null {
  if (!pathname) return null;

  const cleanPathname = normalizeCommunityPathname(pathname);

  for (const [section, prefixes] of SECTION_PATH_PREFIXES) {
    if (prefixes.some(p => cleanPathname === p || cleanPathname.startsWith(`${p}/`))) {
      return section;
    }
  }

  return null;
}

export function getCommunityMenuPathFromPathname(pathname?: string | null): string | null {
  const section = getCommunitySectionFromPathname(pathname);
  return section === 'workflows' ? 'publicity' : section;
}

export function getCurrentCommunityMenuPath(
  pathname: string | null | undefined,
  queryPath: string | null | undefined
): string {
  return (
    getCommunityMenuPathFromPathname(pathname) ||
    queryPath ||
    (pathname === '/community' ? 'app' : '')
  );
}

export function isPcCommunityDetailWithoutSidebarActive(pathname?: string | null): boolean {
  const cleanPathname = normalizeCommunityPathname(pathname);
  const segments = cleanPathname.split('/').filter(Boolean);

  if (segments[0] !== 'community') {
    return false;
  }

  const [, section] = segments;

  if (section === 'models') {
    return segments.length >= 4;
  }

  if (section === 'workflows' || section === 'mcp') {
    return segments.length >= 3;
  }

  return false;
}
