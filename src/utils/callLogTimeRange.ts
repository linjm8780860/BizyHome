import { endOfDay, format, isAfter, isBefore, startOfDay, subDays } from 'date-fns';
import type { DateRange } from 'react-day-picker';

/** 平台保留调用记录天数（最早可查起点） */
export const CALL_LOG_RETENTION_DAYS = 15;

export interface CallLogTimeBounds {
  /** 15 天前 00:00:00（本地） */
  minInstant: Date;
  /** 今天 23:59:59.999（本地） */
  endOfToday: Date;
  /** 供 react-datepicker minDate */
  minDate: Date;
  /** 供 react-datepicker maxDate（含当日） */
  maxDate: Date;
}

/**
 * 创建时间筛选的本地时间边界（与「最早 15 天前、最晚今天日终」一致）。
 */
export function getCallLogTimeBounds(now: Date): CallLogTimeBounds {
  const minInstant = startOfDay(subDays(now, CALL_LOG_RETENTION_DAYS));
  const endOfToday = endOfDay(now);
  const minDate = minInstant;
  const maxDate = startOfDay(now);
  return { minInstant, endOfToday, minDate, maxDate };
}

/**
 * 创建时间默认范围：开始为昨天 00:00:00，结束为今天 23:59:59.999（本地）。
 */
export function getDefaultCallLogCreatedTimeRange(now: Date): DateRange {
  return {
    from: startOfDay(subDays(now, 1)),
    to: endOfDay(now),
  };
}

/**
 * 校验创建时间范围；合法返回 null，否则返回面向用户的错误文案。
 */
export function validateCallLogCreatedRange(from: Date, to: Date, now: Date): string | null {
  const { minInstant, endOfToday } = getCallLogTimeBounds(now);
  if (isBefore(from, minInstant)) {
    return '开始时间不能早于15天前';
  }
  if (isAfter(to, endOfToday)) {
    return '结束时间不能晚于今天';
  }
  if (isAfter(from, to)) {
    return '开始时间不能晚于结束时间';
  }
  return null;
}

/** 请求参数：本地日历的 yyyy-MM-dd HH:mm:ss */
export function formatCallLogApiDateTime(d: Date): string {
  return format(d, 'yyyy-MM-dd HH:mm:ss');
}
