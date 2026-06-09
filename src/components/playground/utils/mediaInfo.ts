/**
 * 媒体信息获取工具
 * 从本地 File 或远程 URL 获取图片/视频/音频的宽高、时长等元数据
 */

import type { PlaygroundTaskDetail, PlaygroundTaskOutput } from '../types/api';

/**
 * 从任务请求参数中提取原始比例设置
 * 返回 'auto' | '16:9' | '1:1' 等，找不到则返回 '1:1'
 */
export function getTaskOriginalRatio(task: PlaygroundTaskDetail): string {
  const params = task.request_params;
  if (!params) return '1:1';

  if (params.aspect_ratio?.value) {
    return String(params.aspect_ratio.value);
  }

  if (params.image_resolution_kit?.ratio) {
    return String(params.image_resolution_kit.ratio);
  }

  if (params.video_resolution_kit?.ratio) {
    return String(params.video_resolution_kit.ratio);
  }

  return '1:1';
}

/**
 * 判断一个输出是否为视频类型
 */
export function isVideoOutput(out: PlaygroundTaskOutput, task: PlaygroundTaskDetail): boolean {
  return (
    !!out.object_key?.toLowerCase().match(/\.(mp4|webm|avi|mov)$/i) || task.media_type === 'VIDEO'
  );
}

/**
 * 批量预计算 auto 比例任务的输出尺寸，结果存入 cache。
 * 应在 store 获取任务数据后、set state 前调用，这样组件渲染时可直接同步读取缓存，
 * 彻底消除"先 1:1 再跳变"的布局跳跃问题。
 */
export async function precomputeAutoRatios(
  tasks: PlaygroundTaskDetail[],
  cache: Map<string, string>
): Promise<void> {
  // 筛选出 ratio 为 auto 且有 outputs 的任务，从中找出缓存尚未覆盖的输出
  const pending: {
    taskId: string | number;
    outId: number;
    url: string;
    mediaType: 'image' | 'video';
  }[] = [];

  for (const task of tasks) {
    const ratio = getTaskOriginalRatio(task);
    if (ratio !== 'auto' || !task.outputs?.length) continue;

    for (const out of task.outputs) {
      if (!out.id || !out.object_key) continue;
      const key = `${task.id}:${out.id}`;
      if (cache.has(key)) continue;

      pending.push({
        taskId: task.id,
        outId: out.id,
        url: out.object_key,
        mediaType: isVideoOutput(out, task) ? 'video' : 'image',
      });
    }
  }

  if (!pending.length) return;

  // 并发计算所有缺失的比例
  await Promise.all(
    pending.map(async ({ taskId, outId, url, mediaType }) => {
      const key = `${taskId}:${outId}`;
      try {
        const info = await getMediaInfoFromUrl(url, mediaType);
        const ratio =
          info.width && info.height ? calculateClosestRatio(info.width, info.height) : '1:1';
        cache.set(key, ratio);
      } catch {
        cache.set(key, '1:1');
      }
    })
  );
}

export interface MediaInfo {
  width?: number;
  height?: number;
  duration?: number;
  ratio?: number;
}

/**
 * 预设比例配置（与 ossCompress.ts 保持一致）
 */
const PRESET_RATIOS = [
  { ratio: '9:16', value: 9 / 16 },
  { ratio: '16:9', value: 16 / 9 },
  { ratio: '3:4', value: 3 / 4 },
  { ratio: '2:3', value: 2 / 3 },
  { ratio: '3:2', value: 3 / 2 },
  { ratio: '4:3', value: 4 / 3 },
  { ratio: '9:21', value: 9 / 21 },
  { ratio: '21:9', value: 21 / 9 },
  { ratio: '1:1', value: 1 },
];

/**
 * 根据实际宽高计算最接近的预设比例
 * @param width 实际宽度
 * @param height 实际高度
 * @returns 最接近的预设比例字符串，如 '16:9', '9:16', '1:1' 等
 */
export function calculateClosestRatio(width: number, height: number): string {
  if (!width || !height || height === 0) {
    return '1:1';
  }

  const actualRatio = width / height;
  let closestRatio = '1:1';
  let minDiff = Infinity;

  for (const preset of PRESET_RATIOS) {
    const diff = Math.abs(actualRatio - preset.value);
    if (diff < minDiff) {
      minDiff = diff;
      closestRatio = preset.ratio;
    }
  }

  return closestRatio;
}

export function getMediaInfo(file: File): Promise<MediaInfo> {
  return new Promise(resolve => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext);
    const isVideo = ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext);

    if (isImage) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          ratio: img.naturalWidth / img.naturalHeight,
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({});
      };
      img.src = url;
    } else if (isVideo || file.type.startsWith('video/') || file.type.startsWith('audio/')) {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve({
          width: video.videoWidth || undefined,
          height: video.videoHeight || undefined,
          duration: video.duration || undefined,
          ratio: video.videoWidth ? video.videoWidth / video.videoHeight : undefined,
        });
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({});
      };
      video.src = url;
    } else {
      resolve({});
    }
  });
}

/**
 * 检测远程资源是否可加载（不带 crossOrigin，避免 CORS 限制）
 * 返回 true 表示资源可正常加载
 */
export function checkUrlLoadable(
  url: string,
  mediaType: 'image' | 'video' | 'audio'
): Promise<boolean> {
  return new Promise(resolve => {
    if (mediaType === 'image') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    } else {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.preload = 'metadata';
      video.onloadedmetadata = () => resolve(true);
      video.onerror = () => resolve(false);
      video.src = url;
    }
    // 超时兜底：10秒内无响应视为失败
    setTimeout(() => resolve(false), 10000);
  });
}

/**
 * 从远程 URL 获取媒体信息（宽高、时长等）
 * 用于 URL 输入场景的校验
 */
export function getMediaInfoFromUrl(
  url: string,
  mediaType: 'image' | 'video' | 'audio'
): Promise<MediaInfo> {
  return new Promise(resolve => {
    let resolved = false;

    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve({});
      }
    }, 10000);

    if (mediaType === 'image') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            ratio: img.naturalWidth / img.naturalHeight,
          });
        }
      };
      img.onerror = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          resolve({});
        }
      };
      img.src = url;
    } else {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          resolve({
            width: video.videoWidth || undefined,
            height: video.videoHeight || undefined,
            duration: video.duration || undefined,
            ratio: video.videoWidth ? video.videoWidth / video.videoHeight : undefined,
          });
        }
      };
      video.onerror = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          resolve({});
        }
      };
      video.src = url;
    }
  });
}
