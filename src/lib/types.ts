// 模型提交请求类型
export interface BizyModelCommitRequest {
  name: string;
  type: ModelType;
  versions: ModelVersionCommit[];
  description?: string;
  base_model?: string;
  cover_image?: string;
  tags?: string[];
}

// 模型类型
export type ModelType =
  | 'Checkpoint'
  | 'TextualInversion'
  | 'Hypernetwork'
  | 'AestheticGradient'
  | 'LORA'
  | 'ControlNet';

// 提交的版本信息
export interface ModelVersionCommit {
  version_name: string;
  file_sha256: string;
  file_size: number;
  release_notes?: string;
  dependencies?: string[];
}

// API 响应基础类型
export interface BaseResponse<T = unknown> {
  code: number;
  message?: string;
  data?: T;
}

// 模型提交响应
export interface ModelCommitResponse {
  id: string;
  version_ids: string[];
  review_status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

// 模型详情
export interface ModelDetail {
  id: string;
  name: string;
  type: ModelType;
  author: string;
  current_version: string;
  download_count: number;
  last_updated: string;
  versions: ModelVersion[];
  source?: 'my' | 'my_fork' | 'others'; // 模型来源
}

// 模型版本详情
export interface ModelVersion {
  id: string;
  version_name: string;
  available: boolean;
  progress?: number;
  file_size: number;
  sha256: string;
  download_url?: string;
  created_at: string;
}

// 错误响应类型
export interface ErrorResponse {
  code: number;
  message: string;
  details?: Record<string, unknown>;
}

// WebSocket 事件类型
export type WSEvent =
  | { event: 'sync-progress'; data: SyncProgress }
  | { event: 'sync-complete'; data: SyncComplete }
  | { event: 'error'; data: WSError };

interface SyncProgress {
  model_id: string;
  version_id: string;
  progress: number;
}

interface SyncComplete {
  model_id: string;
  version_id: string;
  download_url: string;
}

interface WSError {
  code: number;
  message: string;
}

// Zod Schema 类型（如果使用 Zod 进行验证）
import { z } from 'zod';

export const ModelCommitSchema = z.object({
  name: z.string().min(3).max(50),
  type: z.enum([
    'Checkpoint',
    'TextualInversion',
    'Hypernetwork',
    'AestheticGradient',
    'LORA',
    'ControlNet',
  ]),
  versions: z
    .array(
      z.object({
        version_name: z.string().min(1).max(20),
        file_sha256: z.string().regex(/^[a-fA-F0-9]{64}$/),
        file_size: z.number().positive(),
        release_notes: z.string().max(500).optional(),
        dependencies: z.array(z.string()).optional(),
      })
    )
    .min(1),
  description: z.string().max(1000).optional(),
  base_model: z.string().optional(),
  cover_image: z.string().url().optional(),
  tags: z.array(z.string().max(15)).optional(),
});

export type ModelCommitSchemaType = z.infer<typeof ModelCommitSchema>;
