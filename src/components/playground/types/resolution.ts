export interface RatioSizeOption {
  label: string;
  value: string; // 比例，如 '1:1'、'2:3' 或智能模式的值（由配置决定）
  auto?: boolean; // 是否为智能选项
  width?: number; // 仅用于 ImageResolutionOption，基于比例
  height?: number; // 仅用于 ImageResolutionOption，基于比例
}

export interface SizeCustomizer {
  enable: boolean; // 是否允许自定义宽高
  min_height: number;
  max_height: number;
  min_width: number;
  max_width: number;
  max_pixel_num: number;
}

export interface ImageResolutionOption {
  label: string;
  value: string; // 例如 "2K"、"4K"
  ratio_sizes: RatioSizeOption[];
  size_customizer?: SizeCustomizer;
}

export interface ImageResolutionKitSchema {
  forbidden_display?: boolean; // 不展示组件，相当于 hidden
  default_values: {
    resolution: string;
    ratio: string;
  };
  options: ImageResolutionOption[];
}

export interface ImageResolutionKitPayload {
  resolution: string; // 例如 '2K'
  ratio?: string; // '1:1'、'auto'，或在自定义时省略
  width?: number | string; // 宽度，可能为字符串或数字
  height?: number | string; // 高度，可能为字符串或数字
}

export interface VideoResolutionOption {
  label: string;
  value: string; // 例如 "360P"、"720P"
  ratio_sizes: RatioSizeOption[]; // 通常只需要 label、value
}

export interface VideoResolutionKitSchema {
  forbidden_display?: boolean;
  default_values: {
    resolution: string;
    ratio: string;
    audio_generation?: boolean;
  };
  options: VideoResolutionOption[];
  audio_generation?: {
    visiable?: boolean;
    tooltip?: string;
  };
}

export interface VideoResolutionKitPayload {
  resolution: string;
  ratio: string;
  audio_generation?: boolean;
}
