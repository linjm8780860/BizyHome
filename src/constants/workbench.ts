import { SortOption, OrderBy } from '@/types/workbench';

export const WORKFLOW_PAGE_SIZE = 24;
export const FOLDER_NAME_MAX_LENGTH = 20;
export const ROOT_FOLDER_ID = 0;
export const ROOT_FOLDER_NAME = '全部文件';

export const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: '按创建时间', value: 0 },
  { label: '按修改时间', value: 1 },
  { label: '按名称', value: 2 },
];

export const ORDER_BY_OPTIONS: { label: string; value: OrderBy }[] = [
  { label: '升序', value: 1 },
  { label: '降序', value: 0 },
];

export const DEFAULT_SORT: SortOption = 0; // 默认按创建时间
export const DEFAULT_ORDER: OrderBy = 0; // 默认降序

// Drag-to-jump tick interval (ms). Each tick fires one jump while pointer hovers.
export const DRAG_HOVER_PAGE_TURN_DELAY = 600;

// Folder loading: backend batch page size. Decoupled from the responsive
export const FOLDER_LOAD_BATCH_SIZE = 20;

// While dragging, each viewport edge exposes 3 hit zones overlapping the
export const FOLDER_JUMP_AMOUNTS: ReadonlyArray<number> = [1, 2, 3];

export const FOLDER_PAGE_SIZE_BREAKPOINTS: ReadonlyArray<{
  readonly minWidth: number;
  readonly size: number;
}> = [
  { minWidth: 0, size: 2 },
  { minWidth: 660, size: 3 },
  { minWidth: 880, size: 4 },
  { minWidth: 1100, size: 5 },
  { minWidth: 1320, size: 6 },
  { minWidth: 1540, size: 7 },
];

export const FOLDER_PAGE_SIZE_DEFAULT = 5;

export const getFolderPageSizeByWidth = (width: number): number => {
  let result = FOLDER_PAGE_SIZE_BREAKPOINTS[0].size;
  for (const bp of FOLDER_PAGE_SIZE_BREAKPOINTS) {
    if (width >= bp.minWidth) result = bp.size;
    else break;
  }
  return result;
};
