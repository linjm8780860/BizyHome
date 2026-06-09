// Banner相关类型定义

// 跳转类型枚举
export enum JumpType {
  NONE = 0, // 不跳转
  INTERNAL = 1, // 内部跳转
  EXTERNAL = 2, // 外部跳转
}

// Banner数据结构
export interface Banner {
  id: string; // banner唯一标识
  title: string; // banner标题
  content?: string; // banner内容文本
  image_url: string; // banner图片URL
  jump_type: JumpType; // 跳转类型
  jump_url: string; // 跳转链接
  interval?: number; // 轮播间隔(毫秒)
}

// API响应结构
export interface BannerDisplayResponse {
  popup_banners: Banner[]; // 弹框banner列表
  top_right_banners: Banner[]; // 右上角banner列表
}

// Banner组件Props
export interface BannerComponentProps {
  banners: Banner[];
  onClose?: () => void;
  className?: string;
}

// Banner服务状态
export interface BannerState {
  popupBanners: Banner[];
  topRightBanners: Banner[];
  homeTopBanners: Banner[];
  hasShownPopup: boolean; // 是否已显示过弹框
  isLoading: boolean;
  error: string | null;
}
