export interface ErrorItem {
  msg: string;
  time: string;
}

export type TaskRunStatus = 'Pending' | 'Preparing' | 'Queuing' | 'Running' | 'Success' | 'Failed';

export interface TaskErrorReportItem {
  startTime: number;
  status: TaskRunStatus;
  errors: ErrorItem[];
}

const SESSION_KEY = 'task_error_report';

/**
 * 获取任务报错报告全部数据
 */
export const getTaskErrorReport = (): Record<string, TaskErrorReportItem> => {
  if (typeof window === 'undefined') return {};
  try {
    const data = sessionStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : {};
  } catch (e) {
    console.error('Failed to parse task error report from session:', e);
    return {};
  }
};

/**
 * 初始化单个任务的报错入口
 * @param taskId 任务唯一ID
 * @param startTime 任务启动时间戳（用于竞争排序）
 */
export const initTaskErrorEntry = (taskId: string | number, startTime: number) => {
  if (typeof window === 'undefined' || !taskId) return;
  const report = getTaskErrorReport();
  const idStr = String(taskId);
  if (!report[idStr]) {
    report[idStr] = {
      startTime,
      status: 'Preparing', // 初始默认为 Preparing
      errors: [],
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(report));
  }
};

/**
 * 更新任务状态
 * @param taskId 任务唯一ID
 * @param status 任务状态
 */
export const updateTaskStatus = (taskId: string | number, status: TaskRunStatus) => {
  if (typeof window === 'undefined' || !taskId) return;
  const report = getTaskErrorReport();
  const idStr = String(taskId);
  if (report[idStr]) {
    report[idStr].status = status;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(report));
  }
};

/**
 * 更新/追加单个任务的报错信息
 * @param taskId 任务唯一ID
 * @param msg 错误消息
 * @param timeStr 当前时间字符串
 */
export const updateTaskError = (taskId: string | number, msg: string, timeStr: string) => {
  if (typeof window === 'undefined' || !taskId) return;
  const report = getTaskErrorReport();
  const idStr = String(taskId);
  if (!report[idStr]) {
    return;
  }
  report[idStr].errors.push({ msg, time: timeStr });
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(report));
};

/**
 * 获取最晚启动任务的所有错误
 */
export const getLatestTaskErrors = (): ErrorItem[] => {
  const report = getTaskErrorReport();
  const items = Object.values(report);
  if (items.length === 0) return [];

  // 按 startTime 降序排序，取第一个
  const latest = items.sort((a, b) => b.startTime - a.startTime)[0];
  return latest.errors;
};

/**
 * 获取当前所有任务是否都已结束（成功或失败）
 */
export const isAllTasksFinished = (): boolean => {
  const report = getTaskErrorReport();
  const items = Object.values(report);
  if (items.length === 0) return true;
  return items.every(item => item.status === 'Success' || item.status === 'Failed');
};

/**
 * 清空所有任务报错报告
 */
export const clearTaskErrors = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SESSION_KEY);
};
