export type MaterialLayout = 'single' | 'pair' | 'multiple';
export type MaterialType = 'image' | 'img' | 'video' | 'audio' | 'refer';
export type UploadStatus = 'idle' | 'uploading' | 'done' | 'error';

// 前置校验条件
export interface Precondition {
  requires_any?: ('image' | 'video' | 'audio')[];
  error_message?: string;
}

// 校验规则通用结构
export interface ValidationConfig {
  supported_exts: string[];
  min_upload_num?: number;
  max_upload_num: number;
  supported_max_file_size: number;
  precondition?: Precondition;

  // 图片相关
  supported_max_width?: number;
  supported_min_width?: number;
  supported_max_height?: number;
  supported_min_height?: number;
  supported_max_pixel_num?: number;
  supported_min_pixel_num?: number;
  supported_max_pic_ratio?: string | number;
  supported_min_pic_ratio?: string | number;

  // 音视频相关
  supported_max_duration?: number;
  supported_min_duration?: number;
  supported_max_total_duration?: number;

  // 视频相关
  supported_min_fps?: number;
  supported_max_fps?: number;
  supported_codecs?: string[];
}

// 跨类型总限制配置
export interface CommonValidation {
  max_upload_num?: number;
  min_upload_num?: number;
}

export interface InputField {
  material_type: MaterialType | MaterialType[];
  tag?: string;
  display_tag?: boolean;

  // 跨类型总限制
  common_validation?: CommonValidation;

  // 嵌套校验规则：按资源类型分组
  image_validation?: ValidationConfig;
  video_validation?: ValidationConfig;
  audio_validation?: ValidationConfig;

  // 兼容旧结构：直接放在顶层的校验字段
  supported_exts?: string[];
  min_upload_num?: number;
  max_upload_num?: number;
  supported_max_file_size?: number;
  supported_max_width?: number;
  supported_min_width?: number;
  supported_max_height?: number;
  supported_min_height?: number;
  supported_max_pixel_num?: number;
  supported_min_pixel_num?: number;
  supported_max_duration?: number;
  supported_min_duration?: number;
  supported_max_total_duration?: number;
  supported_max_pic_ratio?: string | number;
  supported_min_pic_ratio?: string | number;
}

/** 单个物料配置选项 */
export interface InputMaterialsOption {
  label: string; // e.g. "Front Frame", "Audio Only"
  layout: MaterialLayout;
  widget_id: string; // identifier
  placeholder?: string;
  disable_prompt?: boolean;

  // Pair layout only
  match_dimensions?: boolean;
  swappable?: boolean;

  // Omni Reference
  supports_mention?: boolean;

  input_fields: InputField[];
}

export interface InputMaterialsSchema {
  supported_materials: InputMaterialsOption[];
}

/**
 * 资产详细状态 (Superset of legacy and new definitions)
 */
export interface UploadedAsset {
  // New/Standard fields
  id: string; // unique internal ID
  refId: string; // business reference string (e.g. '@Image 1')
  url: string; // OSS/Blob URL
  type: MaterialType; // mapped to materialType below for compatibility
  status: UploadStatus;
  progress: number;

  // Legacy/Original fields compatibility
  displayName?: string;
  materialType?: MaterialType;
  previewUrl?: string;
  fieldIndex?: number;
  fileName?: string;
  fileSize?: number;

  // Metadata
  file?: File | null;
  width?: number;
  height?: number;
  duration?: number;
}

/** 统一的输入框插槽结构 */
export interface InputMaterialSlot {
  images: string[];
  videos: string[];
  audios: string[];
}

/** 提交后端时的素材负载结构 */
export interface InputMaterialPayloadItem {
  layout: MaterialLayout;
  widget_id: string;
  /**
   * 统一后的输入结构：
   * 包含对旧的 string[][] 结构的兼容，以便能够正常渲染并恢复之前的历史记录。
   * 新结构下，inputs 是 InputMaterialSlot 的数组，每个元素对应一个输入框（slot）。
   */
  inputs: (string[] | InputMaterialSlot)[];
}
