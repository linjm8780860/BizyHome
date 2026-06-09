'use client';

import {
  BaseWidgetSelectConfig,
  DialogConfig,
  ListItem,
  ListData,
  ActionType,
  ActionResult,
} from './BaseConfig';
import { clientFetch } from '@/utils/clientFetch';

interface ModelType {
  value: string;
  label: string;
}

interface BaseModelType {
  value: string;
  label?: string;
}

interface Model {
  id: number;
  name: string;
  type: string;
  versions?: Array<{
    id: number;
    file_name: string;
    cover_urls?: string[];
    [key: string]: any;
  }>;
  counter?: {
    used_count?: number;
    forked_count?: number;
    liked_count?: number;
    downloaded_count?: number;
  };
  tags?: string[];
  [key: string]: any;
}

interface ModelVersion {
  id: number;
  file_name: string;
  [key: string]: any;
}

export class ModelSelectConfig extends BaseWidgetSelectConfig {
  widgetType = 'model';

  private modelTypes: ModelType[] = [];
  private baseModelTypes: BaseModelType[] = [];
  private config: Record<string, any> = {};
  private filterDataLoaded = false;

  /** 初始化数据：加载模型类型和基础模型类型 */
  async initialize(config: Record<string, any>): Promise<void> {
    this.config = config;

    if (this.filterDataLoaded) return;

    try {
      const [modelTypesRes, dictRes] = await Promise.all([
        clientFetch('/special/community/model_types'),
        clientFetch('/special/community/base_model_types'),
      ]);

      if (modelTypesRes?.data) {
        this.modelTypes = modelTypesRes.data.map((item: any) => ({
          value: item.value,
          label: item.label || item.value,
        }));
      }

      if (dictRes?.data) {
        this.baseModelTypes = Array.isArray(dictRes.data)
          ? dictRes.data.map((item: any) => ({
              value: typeof item === 'string' ? item : item.value,
              label: typeof item === 'string' ? item : item.label || item.value,
            }))
          : [];
      }

      this.filterDataLoaded = true;
    } catch (error) {
      console.error('Failed to fetch model types:', error);
      this.modelTypes = [];
      this.baseModelTypes = [];
    }
  }

  /** 获取统一的对话框配置 */
  getConfig(): DialogConfig {
    return {
      groups: [
        {
          contents: [
            {
              id: 'model-select',
              label: '模型选择',
              tabs: [
                { id: 'posts', label: '我的发布', active: true },
                { id: 'forked', label: '我的收藏' },
                { id: 'community', label: '模型广场' },
              ],
              filterConfigs: {
                posts: {
                  posts: [
                    {
                      type: 'tabs',
                      key: 'tabs',
                      label: 'Tabs',
                      defaultValue: 'posts',
                      hidden: true,
                      tabs: [
                        {
                          id: 'posts',
                          label: '发布',
                        },
                      ],
                    },
                    {
                      type: 'search',
                      key: 'keyword',
                      label: '搜索',
                      value: '',
                    },
                    {
                      type: 'select',
                      key: 'sort',
                      label: '排序',
                      options: [
                        { value: 'Recently', label: '最近' },
                        { value: 'Most Used', label: '最多使用' },
                        { value: 'Most Liked', label: '最多点赞' },
                        { value: 'Most Forked', label: '最多收藏' },
                      ],
                      value: 'Recently',
                    },
                    {
                      type: 'multi-select',
                      key: 'model_filter',
                      label: '筛选',
                      value: {
                        model_types: this.config.modelType || [],
                        base_models: this.config.selectedBaseModels || [],
                      },
                      subsets: [
                        {
                          key: 'model_types',
                          label: '模型类型',
                          options: this.modelTypes,
                        },
                        {
                          key: 'base_models',
                          label: '基础模型',
                          options: this.baseModelTypes.map(bm => ({
                            value: bm.value,
                            label: bm.label || bm.value,
                          })),
                        },
                      ],
                    },
                  ],
                },
                forked: {
                  forked: [
                    {
                      type: 'tabs',
                      key: 'tabs',
                      label: 'Tabs',
                      defaultValue: 'forked',
                      hidden: true,
                      tabs: [
                        {
                          id: 'forked',
                          label: '收藏',
                        },
                      ],
                    },
                    {
                      type: 'search',
                      key: 'keyword',
                      label: '搜索',
                      value: '',
                    },
                    {
                      type: 'select',
                      key: 'sort',
                      label: '排序',
                      options: [
                        { value: 'Recently', label: '最近' },
                        { value: 'Most Used', label: '最多使用' },
                        { value: 'Most Liked', label: '最多点赞' },
                        { value: 'Most Forked', label: '最多收藏' },
                      ],
                      value: 'Recently',
                    },
                    {
                      type: 'multi-select',
                      key: 'model_filter',
                      label: '筛选',
                      value: {
                        model_types: this.config.modelType || [],
                        base_models: this.config.selectedBaseModels || [],
                      },
                      subsets: [
                        {
                          key: 'model_types',
                          label: '模型类型',
                          options: this.modelTypes,
                        },
                        {
                          key: 'base_models',
                          label: '基础模型',
                          options: this.baseModelTypes.map(bm => ({
                            value: bm.value,
                            label: bm.label || bm.value,
                          })),
                        },
                      ],
                    },
                  ],
                },
                community: {
                  community: [
                    {
                      type: 'tabs',
                      key: 'tabs',
                      label: 'Tabs',
                      defaultValue: 'community',
                      hidden: true,
                      tabs: [
                        {
                          id: 'community',
                          label: '模型广场',
                        },
                      ],
                    },
                    {
                      type: 'search',
                      key: 'keyword',
                      label: '搜索',
                      value: '',
                    },
                    {
                      type: 'select',
                      key: 'sort',
                      label: '排序',
                      options: [
                        { value: 'Recently', label: '最近' },
                        { value: 'Most Used', label: '最多使用' },
                        { value: 'Most Liked', label: '最多点赞' },
                        { value: 'Most Forked', label: '最多收藏' },
                      ],
                      value: 'Most Used',
                    },
                    {
                      type: 'multi-select',
                      key: 'model_filter',
                      label: '筛选',
                      value: {
                        model_types: this.config.modelType || [],
                        base_models: this.config.selectedBaseModels || [],
                      },
                      subsets: [
                        {
                          key: 'model_types',
                          label: '模型类型',
                          options: this.modelTypes,
                        },
                        {
                          key: 'base_models',
                          label: '基础模型',
                          options: this.baseModelTypes.map(bm => ({
                            value: bm.value,
                            label: bm.label || bm.value,
                          })),
                        },
                      ],
                    },
                  ],
                },
              },
            },
          ],
        },
      ],
    };
  }

  async fetchList(tab: string, page: number, filters: Record<string, any>): Promise<ListData> {
    let mode = 'my';
    if (tab === 'forked') {
      mode = 'my_fork';
    } else if (tab === 'community') {
      mode = 'publicity';
    }

    let apiUrl = '';
    if (mode === 'my' || mode === 'my_fork') {
      apiUrl = `/x/v1/bizy_models/${mode}`;
    } else if (mode === 'publicity') {
      apiUrl = `/x/v1/bizy_models/community`;
    } else if (mode === 'official') {
      apiUrl = `/x/v1/bizy_models/official`;
    }

    const params: Record<string, any> = {
      current: page.toString(),
      page_size: '28',
    };
    if (filters.keyword) {
      params.keyword = filters.keyword;
    }

    let modelTypes: string[] | undefined = undefined;
    if (
      filters.model_filter &&
      typeof filters.model_filter === 'object' &&
      filters.model_filter.model_types !== undefined
    ) {
      modelTypes = filters.model_filter.model_types;
    } else if (filters.model_types !== undefined && Array.isArray(filters.model_types)) {
      modelTypes = filters.model_types;
    }

    if (modelTypes !== undefined) {
      if (modelTypes.length === 0) {
        params.model_types = this.modelTypes.map(t => t.value);
      } else {
        const lowerToOriginValue: Record<string, string> = {};
        this.modelTypes.forEach(t => {
          lowerToOriginValue[String(t.value).toLowerCase()] = t.value;
        });
        params.model_types = modelTypes
          .map((mt: string) => lowerToOriginValue[mt.toLowerCase()])
          .filter(Boolean);
      }
    }

    let baseModels: string[] | undefined = undefined;
    if (
      filters.model_filter &&
      typeof filters.model_filter === 'object' &&
      filters.model_filter.base_models !== undefined
    ) {
      baseModels = filters.model_filter.base_models;
    } else if (filters.base_models !== undefined && Array.isArray(filters.base_models)) {
      baseModels = filters.base_models;
    }
    if (baseModels !== undefined) {
      if (baseModels.length === 0) {
        params.base_models = this.baseModelTypes.map(bm => bm.value);
      } else {
        const lowerToOriginValue: Record<string, string> = {};
        this.baseModelTypes.forEach(bm => {
          lowerToOriginValue[String(bm.value).toLowerCase()] = bm.value;
        });
        params.base_models = baseModels
          .map((bm: string) => lowerToOriginValue[bm.toLowerCase()])
          .filter(Boolean);
      }
    }

    if (filters.sort) {
      params.sort = filters.sort;
    }
    if (mode === 'official') {
      params.mode = mode;
    }

    try {
      const response = await clientFetch(apiUrl, {
        method: 'GET',
        param: params,
      });

      const models: Model[] = response?.data?.list || [];
      const total = response?.data?.total || 0;

      const items: ListItem[] = models.map(model => ({
        id: model.id,
        name: model.name,
        label: model.name,
        metadata: {
          model,
          version: model.versions?.[0],
          type: model.type,
          counter: model.counter,
          tags: model.tags,
        },
      }));

      const pageSize = 28;
      const hasMore = page * pageSize < total;

      return {
        items,
        total,
        hasMore,
      };
    } catch (error) {
      console.error('Failed to fetch model list:', error);
      return {
        items: [],
        total: 0,
        hasMore: false,
      };
    }
  }

  /** 处理选择结果 */
  handleSelect(item: ListItem): ActionResult {
    const model = item.metadata?.model as Model;
    const version = item.metadata?.version as ModelVersion;
    if (!model || !version) {
      throw new Error('Invalid model or version data');
    }

    return {
      actionType: ActionType.APPLY_WIDGET,
      data: {
        version: {
          ...version,
          id: version.id,
          file_name: version.file_name,
        },
        model: model.name,
        modelVersionWidgetName: this.config.modelVersionWidgetName || 'model_version_id',
      },
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  getActionLabel(_item: ListItem): string {
    return '应用';
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  shouldShowDetail(_item: ListItem): boolean {
    return true;
  }
}
