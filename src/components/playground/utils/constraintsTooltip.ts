/**
 * 限制信息 tooltip 构建工具
 * 从 ValidationConfig / InputField 生成可展示的限制说明文本
 */

import { InputField, ValidationConfig } from '../types';

const TYPE_LABELS: Record<string, string> = { image: '图片', video: '视频', audio: '音频' };

/**
 * 从 ValidationConfig 构建限制信息行
 */
export function buildValidationLines(v: ValidationConfig): string[] {
  const lines: string[] = [];

  if (v.supported_exts?.length > 0) {
    lines.push(`格式：${v.supported_exts.join('、')}`);
  }

  if (
    v.supported_max_width ||
    v.supported_min_width ||
    v.supported_max_height ||
    v.supported_min_height
  ) {
    const w =
      v.supported_min_width && v.supported_max_width
        ? `${v.supported_min_width}~${v.supported_max_width}px`
        : v.supported_max_width
          ? `≤${v.supported_max_width}px`
          : v.supported_min_width
            ? `≥${v.supported_min_width}px`
            : '';
    const h =
      v.supported_min_height && v.supported_max_height
        ? `${v.supported_min_height}~${v.supported_max_height}px`
        : v.supported_max_height
          ? `≤${v.supported_max_height}px`
          : v.supported_min_height
            ? `≥${v.supported_min_height}px`
            : '';
    if (w || h) lines.push(`尺寸：${w}${w && h ? ' × ' : ''}${h}`);
  }

  if (v.supported_max_pixel_num || v.supported_min_pixel_num) {
    const parts: string[] = [];
    if (v.supported_min_pixel_num)
      parts.push(`≥${(v.supported_min_pixel_num / 1000000).toFixed(1)}MP`);
    if (v.supported_max_pixel_num)
      parts.push(`≤${(v.supported_max_pixel_num / 1000000).toFixed(1)}MP`);
    if (parts.length) lines.push(`像素：${parts.join(' ~ ')}`);
  }

  if (v.supported_max_pic_ratio || v.supported_min_pic_ratio) {
    const ratio =
      v.supported_min_pic_ratio && v.supported_max_pic_ratio
        ? `${v.supported_min_pic_ratio} ~ ${v.supported_max_pic_ratio}`
        : v.supported_max_pic_ratio
          ? `≤${v.supported_max_pic_ratio}`
          : v.supported_min_pic_ratio
            ? `≥${v.supported_min_pic_ratio}`
            : '';
    if (ratio) lines.push(`宽高比：${ratio}`);
  }

  if (v.supported_max_file_size) {
    lines.push(`大小：单个文件不超过 ${Math.floor(v.supported_max_file_size / 1024 / 1024)}MB`);
  }

  if (v.supported_max_duration || v.supported_min_duration) {
    const dur =
      v.supported_min_duration && v.supported_max_duration
        ? `${v.supported_min_duration}~${v.supported_max_duration}s`
        : v.supported_max_duration
          ? `≤${v.supported_max_duration}s`
          : v.supported_min_duration
            ? `≥${v.supported_min_duration}s`
            : '';
    if (dur) lines.push(`时长：${dur}`);
  }

  if (v.supported_max_total_duration) {
    lines.push(`总时长：≤${v.supported_max_total_duration}s`);
  }

  if (v.supported_max_fps || v.supported_min_fps) {
    const parts: string[] = [];
    if (v.supported_min_fps) parts.push(`≥${v.supported_min_fps}`);
    if (v.supported_max_fps) parts.push(`≤${v.supported_max_fps}`);
    if (parts.length) lines.push(`帧率：${parts.join(' ~ ')}fps`);
  }

  if (v.supported_codecs && v.supported_codecs.length > 0) {
    lines.push(`编码：${v.supported_codecs.join('、')}`);
  }

  if (v.max_upload_num) {
    lines.push(`数量：最多 ${v.max_upload_num} 个`);
  }

  if (v.precondition?.requires_any?.length) {
    const requiredLabels = v.precondition.requires_any.map(t => TYPE_LABELS[t] || t).join('或');
    lines.push(`前置条件：需先上传${requiredLabels}`);
  }

  return lines;
}

export interface TooltipSection {
  label?: string;
  lines: string[];
}

/**
 * 构建字段限制信息的 tooltip 内容（返回字符串数组，由调用方渲染）
 * 支持新的嵌套 validation 结构，也兼容旧的顶层字段
 */
export function buildFieldConstraintsTooltip(fieldConfig: InputField): TooltipSection[] {
  const hasNestedValidation =
    fieldConfig.image_validation || fieldConfig.video_validation || fieldConfig.audio_validation;

  if (hasNestedValidation) {
    const sections: TooltipSection[] = [];
    const hasMultipleTypes =
      [
        fieldConfig.image_validation,
        fieldConfig.video_validation,
        fieldConfig.audio_validation,
      ].filter(Boolean).length > 1;

    if (fieldConfig.common_validation?.max_upload_num != null) {
      sections.push({ lines: [`总数量：最多 ${fieldConfig.common_validation.max_upload_num} 个`] });
    }
    if (fieldConfig.image_validation) {
      const lines = buildValidationLines(fieldConfig.image_validation);
      sections.push({ label: hasMultipleTypes ? '图片' : undefined, lines });
    }
    if (fieldConfig.video_validation) {
      const lines = buildValidationLines(fieldConfig.video_validation);
      sections.push({ label: hasMultipleTypes ? '视频' : undefined, lines });
    }
    if (fieldConfig.audio_validation) {
      const lines = buildValidationLines(fieldConfig.audio_validation);
      sections.push({ label: hasMultipleTypes ? '音频' : undefined, lines });
    }
    return sections;
  }

  // 兼容旧结构
  if (
    fieldConfig.supported_exts ||
    fieldConfig.max_upload_num ||
    fieldConfig.supported_max_file_size
  ) {
    return [
      {
        lines: buildValidationLines({
          supported_exts: fieldConfig.supported_exts || [],
          max_upload_num: fieldConfig.max_upload_num ?? 1,
          supported_max_file_size: fieldConfig.supported_max_file_size ?? Infinity,
          supported_max_width: fieldConfig.supported_max_width,
          supported_min_width: fieldConfig.supported_min_width,
          supported_max_height: fieldConfig.supported_max_height,
          supported_min_height: fieldConfig.supported_min_height,
          supported_max_pixel_num: fieldConfig.supported_max_pixel_num,
          supported_max_pic_ratio: fieldConfig.supported_max_pic_ratio,
          supported_min_pic_ratio: fieldConfig.supported_min_pic_ratio,
          supported_max_duration: fieldConfig.supported_max_duration,
          supported_min_duration: fieldConfig.supported_min_duration,
          supported_max_total_duration: fieldConfig.supported_max_total_duration,
          min_upload_num: fieldConfig.min_upload_num,
        }),
      },
    ];
  }

  return [];
}
