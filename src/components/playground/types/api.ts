import { PlaygroundListItem, PlaygroundPayload } from './index';

export type PlaygroundTaskStatus =
  | 'Pending'
  | 'Preparing'
  | 'Running'
  | 'Success'
  | 'Failed'
  | 'Canceled';

export interface IndicativePriceResponse {
  result: string;
  coin_type: number;
}

export interface TranslateResponse {
  translated: string;
}

export interface CreateTaskResponse {
  id: number | string;
  request_id?: string;
}

export interface PlaygroundTaskOutput {
  id: number;
  object_key?: string;
  output_ext?: string;
  cost_time: number;
  audit_status: number; // 0无需审查 1还没审查 2通过 3未通过 4审查报错
  success: boolean;
  error_msg?: string;
  error_msg_zh?: string;
}

export interface PlaygroundTaskDetail {
  id: number;
  created_at: number;
  status: PlaygroundTaskStatus;
  expired_at?: string;
  executed_at?: string;
  ended_at?: string;
  total_cost_time?: number;
  implement_type: string;
  implement_id: number;
  request_id: string;
  media_type?: string;
  derived?: boolean;
  queue_info?: {
    queue_count?: number;
  };
  queue_id?: number;
  subject_task_id?: number;
  outputs?: PlaygroundTaskOutput[];
  playground?: PlaygroundListItem;
  request_params?: Partial<PlaygroundPayload> & Record<string, any>;
  coin_cost?: number;
  coin_type?: number;
}

export interface TaskHistoryRequest {
  page_size?: number;
  end_timestamp: number;
  start_timestamp?: number;
  media_type?: string;
}
