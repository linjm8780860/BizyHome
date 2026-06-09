/**
 * 素材管理工具
 * 包含上传数量检查、类型匹配、资产分配、前置条件校验等
 *
 * 从该文件 re-export 子模块的所有导出，保持外部 import 路径不变
 */

import { UploadedAsset, InputField, ValidationConfig } from '../types';

// ─── Re-export 子模块 ───────────────────────────────────────────
export { getMediaInfo, getMediaInfoFromUrl, checkUrlLoadable } from './mediaInfo';
export type { MediaInfo } from './mediaInfo';

export {
  resolveValidationConfig,
  validateFileAgainstFieldConfig,
  validateUrlAgainstFieldConfig,
} from './validation';

export { buildValidationLines, buildFieldConstraintsTooltip } from './constraintsTooltip';
export type { TooltipSection } from './constraintsTooltip';
export { isComponentVisible } from './visibility';

// ─── 字段信息查询 ────────────────────────────────────────────────

/**
 * 获取 InputField 的 supported_exts（兼容新旧结构，合并所有 validation 的扩展名）
 */
export function getFieldSupportedExts(fieldConfig: InputField): string[] {
  if (fieldConfig.supported_exts?.length) return fieldConfig.supported_exts;
  const exts = new Set<string>();
  fieldConfig.image_validation?.supported_exts?.forEach(e => exts.add(e));
  fieldConfig.video_validation?.supported_exts?.forEach(e => exts.add(e));
  fieldConfig.audio_validation?.supported_exts?.forEach(e => exts.add(e));
  return [...exts];
}

/**
 * 获取 InputField 的 max_upload_num（兼容新旧结构）
 * 优先使用 common_validation.max_upload_num，否则取各类型 max 之和
 */
export function getFieldMaxUploadNum(fieldConfig: InputField): number {
  if (fieldConfig.common_validation?.max_upload_num != null) {
    return fieldConfig.common_validation.max_upload_num;
  }
  const hasNested =
    fieldConfig.image_validation || fieldConfig.video_validation || fieldConfig.audio_validation;
  if (hasNested) {
    let total = 0;
    if (fieldConfig.image_validation?.max_upload_num)
      total += fieldConfig.image_validation.max_upload_num;
    if (fieldConfig.video_validation?.max_upload_num)
      total += fieldConfig.video_validation.max_upload_num;
    if (fieldConfig.audio_validation?.max_upload_num)
      total += fieldConfig.audio_validation.max_upload_num;
    return total || (fieldConfig.max_upload_num ?? 1);
  }
  return fieldConfig.max_upload_num ?? 1;
}

// ─── 上传数量检查 ────────────────────────────────────────────────

/**
 * 检查指定类型的素材数量是否已达上限
 * 同时检查 common_validation 总量限制和单类型限制
 * currentCount: 当前该类型已有数量, totalCount: 所有类型已有总数量
 */
export function checkTypeUploadCount(
  fieldConfig: InputField,
  fileType: 'image' | 'video' | 'audio',
  currentCount: number,
  totalCount: number
): { allowed: boolean; reason?: string } {
  const typeLabel = fileType === 'video' ? '视频' : fileType === 'audio' ? '音频' : '图片';

  // 1. 检查 common_validation 总量限制
  const commonMax = fieldConfig.common_validation?.max_upload_num;
  if (commonMax != null && totalCount >= commonMax) {
    return { allowed: false, reason: `总数量已达上限（最多 ${commonMax} 个）` };
  }

  // 2. 检查单类型限制
  const validation =
    fileType === 'image'
      ? fieldConfig.image_validation
      : fileType === 'video'
        ? fieldConfig.video_validation
        : fieldConfig.audio_validation;

  if (!validation) {
    const max = fieldConfig.max_upload_num ?? 1;
    return totalCount < max
      ? { allowed: true }
      : { allowed: false, reason: `总数量已达上限（最多 ${max} 个）` };
  }

  if (currentCount >= validation.max_upload_num) {
    return {
      allowed: false,
      reason: `${typeLabel}数量已达上限（最多 ${validation.max_upload_num} 个）`,
    };
  }

  return { allowed: true };
}

/**
 * 检查指定类型的素材数量是否已达上限（基于已有 assets 列表）
 */
export function checkTypeUploadLimit(
  fieldConfig: InputField,
  assets: UploadedAsset[],
  fileType: 'image' | 'video' | 'audio'
): { allowed: boolean; reason?: string } {
  const typeAssets = assets.filter(a => a.type === fileType);
  return checkTypeUploadCount(fieldConfig, fileType, typeAssets.length, assets.length);
}

// ─── 前置条件校验 ────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = { image: '图片', video: '视频', audio: '音频' };

/**
 * 校验前置条件：检查 requires_any 指定的类型是否至少有一个已上传
 * @param validation 当前类型的校验配置
 * @param allAssets 当前布局下所有已上传资产
 * @param currentType 当前上传的类型(image/video/audio)
 */
export function checkPrecondition(
  validation: ValidationConfig,
  allAssets: UploadedAsset[],
  currentType: string
): string | null {
  if (!validation.precondition?.requires_any?.length) return null;

  const { requires_any, error_message } = validation.precondition;
  const satisfied = requires_any.some(reqType =>
    allAssets.some(a => (a.type === 'img' ? 'image' : a.type) === reqType)
  );

  if (satisfied) return null;

  if (error_message) return error_message;

  const requiredLabels = requires_any.map(t => TYPE_LABELS[t] || t).join('或');
  const currentLabel = TYPE_LABELS[currentType] || currentType;
  return `请先上传${requiredLabels}，再上传${currentLabel}`;
}

// ─── 素材类型匹配 ────────────────────────────────────────────────

/**
 * 校验素材类型是否被当前布局的输入字段支持
 * @param asset 要校验的素材
 * @param layoutConfig 布局配置（InputMaterialsOption）
 */
export function isMaterialTypeSupported(asset: UploadedAsset, layoutConfig: any): boolean {
  if (!layoutConfig || !layoutConfig.input_fields) return false;

  return layoutConfig.input_fields.some((field: any) => {
    const fieldType = field.material_type;
    const assetType = asset.type;
    const normalizedAssetType = assetType === 'img' ? 'image' : assetType;
    const fieldExts = getFieldSupportedExts(field);

    const checkTypeMatch = (fType: string) => {
      const normalizedFType = fType === 'img' ? 'image' : fType;
      if (normalizedFType === normalizedAssetType) return true;

      if (normalizedFType === 'refer') {
        const sourceName = asset.file ? asset.file.name : asset.url;
        const ext = sourceName.split('?')[0].split('.').pop()?.toLowerCase() || '';
        if (!ext || sourceName === ext) return true;
        return fieldExts.some((e: string) => e.toLowerCase().includes(ext));
      }
      const sourceName = asset.file ? asset.file.name : asset.url;
      const ext = sourceName.split('?')[0].split('.').pop()?.toLowerCase() || '';
      if (ext && ext !== sourceName) {
        return fieldExts.some((e: string) => e.toLowerCase() === ext);
      }
      return false;
    };

    if (Array.isArray(fieldType)) {
      return fieldType.some(ft => checkTypeMatch(ft));
    }

    return checkTypeMatch(fieldType);
  });
}

// ─── 资产分配 ────────────────────────────────────────────────────

/**
 * 根据素材类型和布局配置，计算下一个资产应该采用的 refId 和 fieldIndex
 */
export function getNextAssetAssignment(
  currentAssets: UploadedAsset[],
  layoutConfig: any,
  assetType?: UploadedAsset['type'],
  assetUrl?: string
): { refId: string; fieldIndex: number; shouldReplaceId?: string } {
  const layout = layoutConfig.layout;
  const fields: any[] = layoutConfig.input_fields || [];

  // 找到匹配该素材类型的字段
  const matchingFieldIndex = assetType
    ? fields.findIndex((field: any) => {
        const fieldType = field.material_type;
        const normalizedAssetType = assetType === 'img' ? 'image' : assetType;

        const checkMatch = (fType: string) => {
          const normalizedFType = fType === 'img' ? 'image' : fType;
          if (normalizedFType === normalizedAssetType) return true;
          if (normalizedFType === 'refer') return true;
          if (assetUrl) {
            const ext = assetUrl.split('?')[0].split('.').pop()?.toLowerCase() || '';
            const fieldExts = getFieldSupportedExts(field);
            if (ext && fieldExts.some((e: string) => e.toLowerCase() === ext)) return true;
          }
          return false;
        };

        if (Array.isArray(fieldType)) return fieldType.some(checkMatch);
        return checkMatch(fieldType);
      })
    : -1;

  const targetFieldIdx = matchingFieldIndex >= 0 ? matchingFieldIndex : 0;
  const targetField = fields[targetFieldIdx];
  const maxNum = getFieldMaxUploadNum(targetField);
  const tag =
    targetField?.tag ||
    (targetFieldIdx === 0 ? '首帧' : targetFieldIdx === 1 ? '尾帧' : `字段${targetFieldIdx + 1}`);

  const fieldAssets = currentAssets.filter(
    a => a.fieldIndex === targetFieldIdx || (a.fieldIndex == null && a.refId === tag)
  );

  if (layout === 'pair' || layout === 'single') {
    if (fieldAssets.length < maxNum) {
      if (maxNum === 1) {
        return { refId: tag, fieldIndex: targetFieldIdx, shouldReplaceId: fieldAssets[0]?.id };
      }
      return { refId: `${tag}${fieldAssets.length + 1}`, fieldIndex: targetFieldIdx };
    }
    return { refId: tag, fieldIndex: targetFieldIdx, shouldReplaceId: fieldAssets[0]?.id };
  }

  // Multiple 或其他
  if (fieldAssets.length < maxNum) {
    const usedIndices = fieldAssets
      .map(a => parseInt(a.refId.match(/\d+/)?.[0] || '0'))
      .filter(n => n > 0);
    let nextIdx = 1;
    while (usedIndices.includes(nextIdx)) nextIdx++;
    return { refId: `${tag}${nextIdx}`, fieldIndex: targetFieldIdx };
  }

  return { refId: tag, fieldIndex: targetFieldIdx, shouldReplaceId: fieldAssets[0]?.id };
}
