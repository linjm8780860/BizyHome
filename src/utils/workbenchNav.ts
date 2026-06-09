import { BreadcrumbItem } from '@/types/workbench';
import { ROOT_FOLDER_ID, ROOT_FOLDER_NAME } from '@/constants/workbench';

export const WORKBENCH_NAV_STORAGE_KEY = 'workbench_return_nav';

export interface WorkbenchNavState {
  folderId: number;
  breadcrumbs: BreadcrumbItem[];
}

export function saveWorkbenchNavState(folderId: number, breadcrumbs: BreadcrumbItem[]): void {
  if (typeof window === 'undefined') return;
  const state: WorkbenchNavState = { folderId, breadcrumbs };
  sessionStorage.setItem(WORKBENCH_NAV_STORAGE_KEY, JSON.stringify(state));
}

export function clearWorkbenchNavState(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(WORKBENCH_NAV_STORAGE_KEY);
  try {
    const historyState = window.history.state || {};
    if (historyState.workbenchState) {
      window.history.replaceState({ ...historyState, workbenchState: undefined }, '');
    }
  } catch (e) {
    console.warn('Failed to clear workbench state from history:', e);
  }
  // Notify active workbench page to reset to root
  window.dispatchEvent(new Event('workbench-nav-reset'));
}

export function readWorkbenchNavState(
  folderIdFromUrl: string | null | undefined
): WorkbenchNavState | null {
  let folderId: number | null = null;
  let breadcrumbs: BreadcrumbItem[] | null = null;

  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(WORKBENCH_NAV_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WorkbenchNavState>;
        if (typeof parsed.folderId === 'number') {
          folderId = parsed.folderId;
        }
        if (Array.isArray(parsed.breadcrumbs) && parsed.breadcrumbs.length > 0) {
          breadcrumbs = parsed.breadcrumbs;
        }
      }
    } catch {
      // ignore invalid storage
    }
  }

  if (folderIdFromUrl != null && folderIdFromUrl !== '') {
    const parsed = parseInt(folderIdFromUrl, 10);
    if (!Number.isNaN(parsed)) {
      folderId = parsed;
    }
  }

  if (folderId === null) {
    return null;
  }

  const defaultBreadcrumbs: BreadcrumbItem[] = [{ id: ROOT_FOLDER_ID, name: ROOT_FOLDER_NAME }];

  return {
    folderId,
    breadcrumbs: breadcrumbs ?? defaultBreadcrumbs,
  };
}

export function appendFromFolderId(url: string, folderId: number): string {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}from_folder_id=${folderId}`;
}

export function buildWorkbenchReturnUrl(folderId: number): string {
  return `/workbench?folder_id=${folderId}`;
}
