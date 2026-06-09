/**
 * 素材校验逻辑
 * 包括文件校验、URL 校验、校验配置解析等
 */

import { InputField, ValidationConfig } from '../types';
import { showErrorToast } from '@/utils/toast';
import { isVideoFile, isAudioFile } from '@/utils/fileTypes';
import { MediaInfo, getMediaInfo, getMediaInfoFromUrl } from './mediaInfo';

export type { MediaInfo } from './mediaInfo';

/**
 * 根据文件类型解析对应的 ValidationConfig
 * 优先使用嵌套的 xxx_validation，不存在时回退到顶层字段（兼容旧结构）
 */
export function resolveValidationConfig(
  file: File,
  fieldConfig: InputField
): ValidationConfig | undefined {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext);
  const isVideo = isVideoFile(file.name) || ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext);
  const isAudio = isAudioFile(file.name) || ['mp3', 'wav', 'flac', 'aac', 'ogg'].includes(ext);

  // 优先使用嵌套的 validation
  if (isImage && fieldConfig.image_validation) return fieldConfig.image_validation;
  if (isVideo && fieldConfig.video_validation) return fieldConfig.video_validation;
  if (isAudio && fieldConfig.audio_validation) return fieldConfig.audio_validation;

  // 回退：如果存在任何嵌套 validation 但不匹配当前文件类型，尝试按 material_type 推断
  if (
    fieldConfig.image_validation ||
    fieldConfig.video_validation ||
    fieldConfig.audio_validation
  ) {
    const materialType = fieldConfig.material_type;
    const mt = Array.isArray(materialType) ? materialType : [materialType];
    if (mt.includes('image') || mt.includes('img') || mt.includes('refer')) {
      if (fieldConfig.image_validation) return fieldConfig.image_validation;
    }
    if (mt.includes('video') && fieldConfig.video_validation) return fieldConfig.video_validation;
    if (mt.includes('audio') && fieldConfig.audio_validation) return fieldConfig.audio_validation;
    return (
      fieldConfig.image_validation || fieldConfig.video_validation || fieldConfig.audio_validation
    );
  }

  // 兼容旧结构：顶层字段
  const hasOldConfig = Object.keys(fieldConfig).some(
    key => key.startsWith('supported_') || key === 'max_upload_num' || key === 'min_upload_num'
  );
  if (hasOldConfig) {
    return {
      supported_exts: fieldConfig.supported_exts || [],
      max_upload_num: fieldConfig.max_upload_num ?? 1,
      supported_max_file_size: fieldConfig.supported_max_file_size ?? Infinity,
      supported_max_width: fieldConfig.supported_max_width,
      supported_min_width: fieldConfig.supported_min_width,
      supported_max_height: fieldConfig.supported_max_height,
      supported_min_height: fieldConfig.supported_min_height,
      supported_max_pixel_num: fieldConfig.supported_max_pixel_num,
      supported_min_pixel_num: fieldConfig.supported_min_pixel_num,
      supported_max_pic_ratio: fieldConfig.supported_max_pic_ratio,
      supported_min_pic_ratio: fieldConfig.supported_min_pic_ratio,
      supported_max_duration: fieldConfig.supported_max_duration,
      supported_min_duration: fieldConfig.supported_min_duration,
      supported_max_total_duration: fieldConfig.supported_max_total_duration,
      min_upload_num: fieldConfig.min_upload_num,
    };
  }

  return undefined;
}

/** 解析比例为数值，支持数字（如 8）和字符串（如 "16:9"）两种格式 */
function parseRatio(ratio: string | number): number {
  if (typeof ratio === 'number') return ratio;
  if (ratio.includes(':')) {
    const [w, h] = ratio.split(':').map(Number);
    return w / h;
  }
  return Number(ratio) || 1;
}

/**
 * 校验单个文件是否符合字段配置的所有限制规则
 * 不符合时自动弹出 toast 并返回 false
 */
export async function validateFileAgainstFieldConfig(
  file: File,
  fieldConfig: InputField,
  existingDuration: number = 0
): Promise<boolean> {
  const validation = resolveValidationConfig(file, fieldConfig);
  if (!validation) return true;

  const {
    supported_exts,
    supported_max_file_size,
    supported_max_width,
    supported_min_width,
    supported_max_height,
    supported_min_height,
    supported_max_pixel_num,
    supported_min_pixel_num,
    supported_max_duration,
    supported_min_duration,
    supported_max_pic_ratio,
    supported_min_pic_ratio,
  } = validation;

  // 1. 扩展名校验
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (supported_exts?.length > 0 && !supported_exts.map(e => e.toLowerCase()).includes(ext)) {
    showErrorToast(`格式不支持，仅支持 ${supported_exts.join('、')}`);
    return false;
  }

  // 2. 文件大小校验
  if (supported_max_file_size && file.size > supported_max_file_size) {
    showErrorToast(`文件过大，最大支持 ${Math.floor(supported_max_file_size / 1024 / 1024)}MB`);
    return false;
  }

  // 3. 图片/视频媒体属性校验
  const mediaInfo = await getMediaInfo(file);
  const isVideoFile_ = file.type.startsWith('video/');
  const isAudioFile_ = file.type.startsWith('audio/');
  const mediaLabel = isAudioFile_ ? '音频' : isVideoFile_ ? '视频' : '图片';

  // 3.1 宽高校验
  if (mediaInfo.width && mediaInfo.height) {
    if (supported_max_width && mediaInfo.width > supported_max_width) {
      showErrorToast(`${mediaLabel}宽度超出限制，最大支持 ${supported_max_width}px`);
      return false;
    }
    if (supported_min_width && mediaInfo.width < supported_min_width) {
      showErrorToast(`${mediaLabel}宽度不足，最小需要 ${supported_min_width}px`);
      return false;
    }
    if (supported_max_height && mediaInfo.height > supported_max_height) {
      showErrorToast(`${mediaLabel}高度超出限制，最大支持 ${supported_max_height}px`);
      return false;
    }
    if (supported_min_height && mediaInfo.height < supported_min_height) {
      showErrorToast(`${mediaLabel}高度不足，最小需要 ${supported_min_height}px`);
      return false;
    }

    // 3.2 像素总数校验
    if (supported_max_pixel_num && mediaInfo.width * mediaInfo.height > supported_max_pixel_num) {
      showErrorToast(`${mediaLabel}像素超出限制，最大支持 ${supported_max_pixel_num / 1000000}MP`);
      return false;
    }
    if (supported_min_pixel_num && mediaInfo.width * mediaInfo.height < supported_min_pixel_num) {
      showErrorToast(`${mediaLabel}像素不足，最小需要 ${supported_min_pixel_num / 1000000}MP`);
      return false;
    }

    // 3.3 宽高比校验
    if (mediaInfo.ratio) {
      if (supported_max_pic_ratio) {
        const maxRatio = parseRatio(supported_max_pic_ratio);
        if (mediaInfo.ratio > maxRatio) {
          showErrorToast(`${mediaLabel}宽高比超出限制，最大支持 ${supported_max_pic_ratio}`);
          return false;
        }
      }
      if (supported_min_pic_ratio) {
        const minRatio = parseRatio(supported_min_pic_ratio);
        if (mediaInfo.ratio < minRatio) {
          showErrorToast(`${mediaLabel}宽高比不足，最小需要 ${supported_min_pic_ratio}`);
          return false;
        }
      }
    }
  }

  // 3.4 视频/音频时长校验
  if (mediaInfo.duration) {
    if (supported_max_duration && mediaInfo.duration > supported_max_duration) {
      showErrorToast(`${mediaLabel}时长超出限制，最大支持 ${supported_max_duration}秒`);
      return false;
    }
    if (supported_min_duration && mediaInfo.duration < supported_min_duration) {
      showErrorToast(`${mediaLabel}时长不足，最小需要 ${supported_min_duration}秒`);
      return false;
    }
    // 3.4.1 总时长校验（supported_max_total_duration 优先级高于 supported_max_duration）
    if (validation.supported_max_total_duration) {
      const totalTime = existingDuration + mediaInfo.duration;
      if (totalTime > validation.supported_max_total_duration) {
        showErrorToast(
          `${mediaLabel}总时长超出限制，最大支持 ${validation.supported_max_total_duration}秒`
        );
        return false;
      }
    }
  }

  return true;
}

/**
 * 校验远程 URL 资源是否符合字段配置的限制规则
 * 与 validateFileAgainstFieldConfig 类似，但跳过文件大小等无法从 URL 获取的校验项
 * 不符合时自动弹出 toast 并返回 false
 */
export async function validateUrlAgainstFieldConfig(
  url: string,
  mediaType: 'image' | 'video' | 'audio',
  fieldConfig: InputField,
  existingDuration: number = 0
): Promise<MediaInfo | null> {
  // 从 URL 路径提取扩展名
  const pathname = url.split('?')[0];
  const ext = pathname.split('.').pop()?.toLowerCase() || '';
  const mediaLabel = mediaType === 'audio' ? '音频' : mediaType === 'video' ? '视频' : '图片';

  // 构建 validation（使用旧结构兼容路径，因为 modelzoo 场景不走嵌套 validation）
  const hasOldConfig = Object.keys(fieldConfig).some(
    key => key.startsWith('supported_') || key === 'max_upload_num' || key === 'min_upload_num'
  );

  let validation: ValidationConfig | undefined;
  if (hasOldConfig) {
    validation = {
      supported_exts: fieldConfig.supported_exts || [],
      max_upload_num: fieldConfig.max_upload_num ?? 1,
      supported_max_file_size: fieldConfig.supported_max_file_size ?? Infinity,
      supported_max_width: fieldConfig.supported_max_width,
      supported_min_width: fieldConfig.supported_min_width,
      supported_max_height: fieldConfig.supported_max_height,
      supported_min_height: fieldConfig.supported_min_height,
      supported_max_pixel_num: fieldConfig.supported_max_pixel_num,
      supported_min_pixel_num: fieldConfig.supported_min_pixel_num,
      supported_max_pic_ratio: fieldConfig.supported_max_pic_ratio,
      supported_min_pic_ratio: fieldConfig.supported_min_pic_ratio,
      supported_max_duration: fieldConfig.supported_max_duration,
      supported_min_duration: fieldConfig.supported_min_duration,
      supported_max_total_duration: fieldConfig.supported_max_total_duration,
      min_upload_num: fieldConfig.min_upload_num,
    };
  } else if (mediaType === 'image' && fieldConfig.image_validation) {
    validation = fieldConfig.image_validation;
  } else if (mediaType === 'video' && fieldConfig.video_validation) {
    validation = fieldConfig.video_validation;
  } else if (mediaType === 'audio' && fieldConfig.audio_validation) {
    validation = fieldConfig.audio_validation;
  }

  if (!validation) return {} as MediaInfo;

  const {
    supported_exts,
    supported_max_width,
    supported_min_width,
    supported_max_height,
    supported_min_height,
    supported_max_pixel_num,
    supported_min_pixel_num,
    supported_max_duration,
    supported_min_duration,
    supported_max_pic_ratio,
    supported_min_pic_ratio,
  } = validation;

  // 1. 扩展名校验
  if (
    supported_exts?.length > 0 &&
    ext &&
    !supported_exts.map(e => e.toLowerCase()).includes(ext)
  ) {
    showErrorToast(`格式不支持，仅支持 ${supported_exts.join('、')}`);
    return null;
  }

  // 2. 从远程加载获取媒体属性
  const mediaInfo = await getMediaInfoFromUrl(url, mediaType);

  // 3. 宽高校验
  if (mediaInfo.width && mediaInfo.height) {
    if (supported_max_width && mediaInfo.width > supported_max_width) {
      showErrorToast(`${mediaLabel}宽度超出限制，最大支持 ${supported_max_width}px`);
      return null;
    }
    if (supported_min_width && mediaInfo.width < supported_min_width) {
      showErrorToast(`${mediaLabel}宽度不足，最小需要 ${supported_min_width}px`);
      return null;
    }
    if (supported_max_height && mediaInfo.height > supported_max_height) {
      showErrorToast(`${mediaLabel}高度超出限制，最大支持 ${supported_max_height}px`);
      return null;
    }
    if (supported_min_height && mediaInfo.height < supported_min_height) {
      showErrorToast(`${mediaLabel}高度不足，最小需要 ${supported_min_height}px`);
      return null;
    }

    // 像素总数校验
    if (supported_max_pixel_num && mediaInfo.width * mediaInfo.height > supported_max_pixel_num) {
      showErrorToast(`${mediaLabel}像素超出限制，最大支持 ${supported_max_pixel_num / 1000000}MP`);
      return null;
    }
    if (supported_min_pixel_num && mediaInfo.width * mediaInfo.height < supported_min_pixel_num) {
      showErrorToast(`${mediaLabel}像素不足，最小需要 ${supported_min_pixel_num / 1000000}MP`);
      return null;
    }

    // 宽高比校验
    if (mediaInfo.ratio) {
      if (supported_max_pic_ratio) {
        const maxRatio = parseRatio(supported_max_pic_ratio);
        if (mediaInfo.ratio > maxRatio) {
          showErrorToast(`${mediaLabel}宽高比超出限制，最大支持 ${supported_max_pic_ratio}`);
          return null;
        }
      }
      if (supported_min_pic_ratio) {
        const minRatio = parseRatio(supported_min_pic_ratio);
        if (mediaInfo.ratio < minRatio) {
          showErrorToast(`${mediaLabel}宽高比不足，最小需要 ${supported_min_pic_ratio}`);
          return null;
        }
      }
    }
  }

  // 4. 时长校验
  if (mediaInfo.duration) {
    if (supported_max_duration && mediaInfo.duration > supported_max_duration) {
      showErrorToast(`${mediaLabel}时长超出限制，最大支持 ${supported_max_duration}秒`);
      return null;
    }
    if (supported_min_duration && mediaInfo.duration < supported_min_duration) {
      showErrorToast(`${mediaLabel}时长不足，最小需要 ${supported_min_duration}秒`);
      return null;
    }
    if (validation.supported_max_total_duration) {
      const totalTime = existingDuration + mediaInfo.duration;
      if (totalTime > validation.supported_max_total_duration) {
        showErrorToast(
          `${mediaLabel}总时长超出限制，最大支持 ${validation.supported_max_total_duration}秒`
        );
        return null;
      }
    }
  }

  return mediaInfo;
}
