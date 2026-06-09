import { clientFetch } from '@/utils/clientFetch';
import { ComfyFolder, Workflow } from '@/types/workbench';

export const fetchDraftList = async (
  folder_id: number,
  page: number,
  page_size: number,
  sort?: number,
  order_by?: number,
  name?: string,
  signal?: AbortSignal
): Promise<{ data: { list: Workflow[]; total: number } }> => {
  const param: Record<string, string> = {
    folder_id: folder_id.toString(),
    current: page.toString(),
    page_size: page_size.toString(),
  };

  if (sort !== undefined) param.sort = sort.toString();
  if (order_by !== undefined) param.order_by = order_by.toString();
  if (name) param.name = name;

  return clientFetch('/x/v1/comfy/draft', {
    method: 'GET',
    param,
    signal,
  });
};

export const fetchFolderList = async (
  folder_id: number,
  page: number,
  page_size: number,
  sort?: number,
  order_by?: number,
  name?: string,
  signal?: AbortSignal
): Promise<{ data: { list: ComfyFolder[]; total: number } }> => {
  const param: Record<string, string> = {
    folder_id: folder_id.toString(),
    current: page.toString(),
    page_size: page_size.toString(),
  };

  if (sort !== undefined) param.sort = sort.toString();
  if (order_by !== undefined) param.order_by = order_by.toString();
  if (name) param.name = name;

  return clientFetch('/x/v1/comfy/draft/folder', {
    method: 'GET',
    param,
    signal,
  });
};

export const createDraft = async (
  name: string,
  create_mode: string,
  type: number,
  folder_id: number = 0,
  content_key?: string
): Promise<{ data: { id: number } }> => {
  const body: Record<string, string | number> = {
    name,
    create_mode,
    type,
    folder_id,
  };
  if (content_key) {
    body.content_key = content_key;
  }
  return clientFetch('/x/v1/comfy/draft', {
    method: 'POST',
    body,
  });
};

export const createFolder = async (name: string, parent_folder_id: number = 0) => {
  return clientFetch('/x/v1/comfy/draft/folder', {
    method: 'POST',
    body: {
      name,
      parent_folder_id,
    },
  });
};

export const moveDraft = async (id: number, target_folder_id: number) => {
  return clientFetch(`/x/v1/comfy/draft/${id}/move`, {
    method: 'PUT',
    body: { target_folder_id },
  });
};

export const moveFolder = async (id: number, target_folder_id: number) => {
  return clientFetch(`/x/v1/comfy/draft/folder/${id}/move`, {
    method: 'PUT',
    body: { target_folder_id },
  });
};

export const deleteFolder = async (id: number) => {
  return clientFetch(`/x/v1/comfy/draft/folder/${id}`, {
    method: 'DELETE',
  });
};

export const renameFolder = async (id: number, name: string) => {
  return clientFetch(`/x/v1/comfy/draft/folder/${id}/rename`, {
    method: 'PUT',
    body: { name },
  });
};

export const renameDraft = async (id: number, name: string) => {
  return clientFetch(`/x/v1/comfy/draft/${id}/rename`, {
    method: 'PUT',
    body: { name },
  });
};

export const copyDraft = async (id: number) => {
  return clientFetch(`/x/v1/comfy/draft/${id}/copy`, {
    method: 'POST',
  });
};

export const deleteDraft = async (id: number) => {
  return clientFetch(`/x/v1/comfy/draft/${id}`, {
    method: 'DELETE',
  });
};

export const batchDeleteDrafts = async (draft_ids: number[]) => {
  return clientFetch('/x/v1/comfy/draft/batch_delete', {
    method: 'DELETE',
    body: { ids: draft_ids },
  });
};
