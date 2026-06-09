import type { PlaygroundTaskStatus } from './types/api';

export const PLAYGROUND_ENUM_FIELDS = [
  'frames',
  'fps',
  'aspect_ratio',
  'image_resolution',
  'video_resolution',
] as const;

export type PlaygroundEnumFieldKey = (typeof PLAYGROUND_ENUM_FIELDS)[number];

export const PLAYGROUND_SWITCH_FIELDS = ['web_search'] as const;

export type PlaygroundSwitchFieldKey = (typeof PLAYGROUND_SWITCH_FIELDS)[number];

export const PLAYGROUND_ENUM_META: Record<
  PlaygroundEnumFieldKey,
  {
    label: string;
    tooltip: string;
  }
> = {
  frames: {
    label: '帧数',
    tooltip: '帧数',
  },
  fps: {
    label: '帧率',
    tooltip: '帧率',
  },
  aspect_ratio: {
    label: '比例',
    tooltip: '比例',
  },
  image_resolution: {
    label: '图片分辨率',
    tooltip: '图片分辨率',
  },
  video_resolution: {
    label: '视频分辨率',
    tooltip: '视频分辨率',
  },
};

export const PLAYGROUND_SWITCH_META: Record<
  PlaygroundSwitchFieldKey,
  {
    label: string;
    tooltip: string;
  }
> = {
  web_search: {
    label: '联网查询',
    tooltip: '按需搜索网页',
  },
};

export const PLAYGROUND_REFERENCE_LAYOUT_ID = 'm_unified_r';

export const PLAYGROUND_POLLING_TASK_STATUSES: PlaygroundTaskStatus[] = [
  'Pending',
  'Preparing',
  'Running',
];

export const PLAYGROUND_PENDING_TASK_STATUSES: PlaygroundTaskStatus[] = ['Pending', 'Preparing'];

export enum PlaygroundImplementType {
  TRD_API = 'TRD_API',
  COMFY_TASK = 'COMFY_TASK',
}
