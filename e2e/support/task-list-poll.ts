import type { Page, Response } from '@playwright/test';

export type TaskListOutput = {
  id?: number;
  object_url?: string;
  output_ext?: string;
  cost_time?: number;
  audit_status?: number;
  error_type?: string;
};

export type TaskListItem = {
  id: number;
  status: string;
  type?: string;
  created_at: string;
  running_at?: string;
  ended_at?: string;
  outputs?: TaskListOutput[];
};

type TaskListPayload = {
  code: number;
  message?: string;
  status?: boolean;
  data?: {
    total?: number;
    list?: TaskListItem[];
  };
};

function parseApiDateTime(isoLike: string): number {
  const normalized = isoLike.includes('T') ? isoLike : isoLike.replace(' ', 'T');
  return new Date(normalized).getTime();
}

function isComfyTaskListPost(response: Response, urlSubstring: string): boolean {
  return response.request().method() === 'POST' && response.url().includes(urlSubstring);
}

/** 与前端列表顺序一致：有 taskId 只认该条；否则只认 list[0]（最新一条） */
function pickMatchingTask(
  list: TaskListItem[],
  options: { taskId?: number; thresholdMs?: number }
): TaskListItem | undefined {
  const { taskId, thresholdMs } = options;
  const candidate =
    taskId != null ? list.find(item => item.id === taskId) : list.length > 0 ? list[0] : undefined;
  if (!candidate) return undefined;
  if (candidate.status !== 'Success') return undefined;
  if (!Array.isArray(candidate.outputs) || candidate.outputs.length === 0) return undefined;
  if (thresholdMs != null) {
    const t = parseApiDateTime(candidate.created_at);
    if (t < thresholdMs) return undefined;
  }
  return candidate;
}

/**
 * 等待页面发起的 POST task/list 响应中，出现目标任务的 Success + outputs。
 * - 推荐传入 `taskId`（与 webapp/task/create 返回的 data.task_id 一致），在列表中只匹配该 id。
 * - 未传 `taskId` 时只检查 `list[0]`，并可用 `notBeforeMs` + `clockSkewMs` 排除更早任务。
 */
export async function waitForRecentSuccessTaskWithOutputs(
  page: Page,
  options: {
    taskId?: number;
    /** 无 taskId 时建议传；有 taskId 时可选（用于再校验创建时间） */
    notBeforeMs?: number;
    clockSkewMs?: number;
    timeoutMs: number;
    listUrlIncludes?: string;
  }
): Promise<TaskListItem> {
  const {
    taskId,
    notBeforeMs,
    clockSkewMs = 15_000,
    timeoutMs,
    listUrlIncludes = '/api/w/v1/comfy/task/list',
  } = options;

  if (taskId == null && notBeforeMs == null) {
    throw new Error('waitForRecentSuccessTaskWithOutputs: 须提供 taskId 或 notBeforeMs');
  }

  const thresholdMs = notBeforeMs != null ? notBeforeMs - clockSkewMs : undefined;
  let captured: TaskListItem | undefined;

  await page.waitForResponse(
    async res => {
      if (!isComfyTaskListPost(res, listUrlIncludes) || !res.ok()) {
        return false;
      }
      let json: TaskListPayload;
      try {
        json = (await res.json()) as TaskListPayload;
      } catch {
        return false;
      }
      if (json.code !== 20000 || !Array.isArray(json.data?.list)) {
        return false;
      }
      const match = pickMatchingTask(json.data.list, { taskId, thresholdMs });
      if (!match) {
        return false;
      }
      captured = match;
      return true;
    },
    { timeout: timeoutMs }
  );

  if (!captured) {
    throw new Error('waitForRecentSuccessTaskWithOutputs: matched without captured item');
  }
  return captured;
}

/** POST /api/w/v1/webapp/task/create 成功响应中的 task_id */
export async function waitForWebappTaskCreate(
  page: Page,
  options: { timeoutMs: number }
): Promise<number> {
  const res = await page.waitForResponse(
    r =>
      r.request().method() === 'POST' && r.url().includes('/api/w/v1/webapp/task/create') && r.ok(),
    { timeout: options.timeoutMs }
  );
  const json = (await res.json()) as { code?: number; data?: { task_id?: number } };
  if (json.code !== 20000 || json.data?.task_id == null) {
    throw new Error(`waitForWebappTaskCreate: unexpected payload code=${json.code}`);
  }
  return json.data.task_id;
}
