/** Base Config for Widget Select Dialogs */
import React from 'react';

export interface TabConfig {
  id: string;
  label: string;
  active?: boolean;
  icon?: React.ReactNode;
  subtitle?: string;
}

export interface TabGroup {
  tabs: TabConfig[];
}

/** Content 配置：每个 Content 对应侧边栏的一个选项 */
export interface ContentConfig {
  id: string;
  label: string;
  icon?: React.ReactNode;
  subtitle?: string;
  tabs: TabConfig[];
  filterConfigs: FilterConfigMap;
}

/** Content 分组：用于侧边栏分组显示 */
export interface ContentGroup {
  contents: ContentConfig[];
}

/** 统一的对话框配置 */
export interface DialogConfig {
  groups: ContentGroup[];
}

export interface TabFilterItem {
  id: string;
  label: string;
  value?: Record<string, any>;
}

export interface FilterConfig {
  type: 'search' | 'select' | 'multi-select' | 'tabs';
  key: string;
  label: string;
  options?: Array<{ value: string; label: string }>;
  value?: any;
  defaultValue?: string;
  tabs?: TabFilterItem[];
  hidden?: boolean;
  subsets?: Array<{
    key: string;
    label: string;
    options: Array<{ value: string; label: string }>;
    singleSelect?: boolean; // 是否单选，默认为 false（多选）
  }>;
}

/** Filter 配置映射类型：contentTab -> filterTab -> FilterConfig[] */
export type FilterConfigMap = {
  [contentTab: string]: {
    [filterTab: string]: FilterConfig[];
  };
};

export interface ListItem {
  id: string | number;
  name: string;
  label?: string;
  metadata?: Record<string, any>;
  [key: string]: any;
}

export interface ListData {
  items: ListItem[];
  total: number;
  hasMore: boolean;
}

/** 操作类型枚举 */
export enum ActionType {
  APPLY_WIDGET = 'applyWidget',
  REPLACE_WORKFLOW = 'replaceWorkflow',
  ADD_NODE = 'addNode',
}

/** 操作结果 */
export interface ActionResult {
  actionType: ActionType;
  data: Record<string, any>;
}

export abstract class BaseWidgetSelectConfig {
  abstract widgetType: string;

  /** 初始化数据 */
  abstract initialize(config: Record<string, any>): Promise<void>;

  /** 获取统一的对话框配置 */
  abstract getConfig(): DialogConfig;

  /** 获取所有 contents */
  getAllContents(): ContentConfig[] {
    const config = this.getConfig();
    return config.groups.flatMap(group => group.contents);
  }

  /** 根据 contentId 获取对应的 content */
  getContentById(contentId: string): ContentConfig | undefined {
    return this.getAllContents().find(c => c.id === contentId);
  }

  /** 获取列表数据（分页） */
  abstract fetchList(tab: string, page: number, filters: Record<string, any>): Promise<ListData>;

  /** 处理选择结果，转换为统一的格式 */
  abstract handleSelect(item: ListItem): ActionResult;

  /** 获取操作按钮的显示文本 */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  getActionLabel?(_item: ListItem): string {
    return '应用';
  }

  /** 是否需要显示详情页 */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  shouldShowDetail?(_item: ListItem): boolean {
    return false;
  }
}
