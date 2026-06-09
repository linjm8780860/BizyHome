'use client';

import React from 'react';
import Image from 'next/image';
import workflowIcon from '@/assets/images/workflowIcon.svg';
import modelIcon from '@/assets/images/modelIcon.svg';
import myIcon from '@/assets/images/myIcon.svg';
import {
  BaseWidgetSelectConfig,
  ContentConfig,
  DialogConfig,
  ListItem,
  ListData,
  ActionType,
  ActionResult,
} from './BaseConfig';
import { clientFetch } from '@/utils/clientFetch';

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

export class CommunityConfig extends BaseWidgetSelectConfig {
  widgetType = 'community';

  /** 使用侧边栏布局 */
  getLayoutType(): 'tabs' | 'sidebar' {
    return 'sidebar';
  }

  private modelTypes: Array<{ value: string; label: string }> = [];
  private baseModelTypes: Array<{ value: string; label?: string }> = [];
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
    const contents = this.getContentsData();
    return {
      groups: [
        {
          contents: contents.filter(c => c.id === 'workflow' || c.id === 'models'),
        },
        {
          contents: contents.filter(c => c.id === 'my'),
        },
      ],
    };
  }

  /** 获取 Content 数据 */
  private getContentsData(): ContentConfig[] {
    const workflowIconElement = <Image src={workflowIcon} alt="workflow" width={20} height={20} />;
    const modelIconElement = <Image src={modelIcon} alt="model" width={20} height={20} />;
    const myIconElement = <Image src={myIcon} alt="my" width={20} height={20} />;

    return [
      {
        id: 'workflow',
        label: '工作流',
        icon: workflowIconElement,
        tabs: [
          {
            id: 'publicity',
            label: '工作流',
            active: true,
          },
        ],
        subtitle: '浏览所有工作流',
        filterConfigs: {
          publicity: {
            workflow: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'workflow',
                tabs: [
                  {
                    id: 'workflow',
                    label: '工作流',
                    value: {
                      mode: 'publicity',
                    },
                  },
                  // {
                  //   id: 'official',
                  //   label: '官方示例',
                  //   value: {
                  //     mode: 'official',
                  //   },
                  // },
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
                  { value: 'Auto', label: '推荐' },
                  { value: 'Recently', label: '最近' },
                  { value: 'Most Forked', label: '最多收藏' },
                  { value: 'Most Liked', label: '最多点赞' },
                  { value: 'Most Downloaded', label: '最多下载' },
                ],
                value: 'Auto',
              },
              {
                type: 'multi-select',
                key: 'model_filter',
                label: '筛选',
                value: {
                  model_types: ['Workflow'],
                  base_models: [],
                  selected_model_types: [],
                },
                subsets: [
                  {
                    key: 'base_models',
                    label: '基础模型',
                    options: this.baseModelTypes.map(bm => ({
                      value: bm.value,
                      label: bm.label || bm.value,
                    })),
                  },
                  {
                    key: 'has_draft',
                    label: '可在线运行',
                    options: [
                      { value: 'true', label: '已验证' },
                      { value: 'false', label: '未验证' },
                    ],
                    singleSelect: true, // 只能选一个
                  },
                ],
              },
            ],
            official: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'official',
                tabs: [
                  {
                    id: 'workflow',
                    label: '工作流',
                    value: {
                      mode: 'publicity',
                    },
                  },
                  // {
                  //   id: 'official',
                  //   label: '官方示例',
                  //   value: {
                  //     mode: 'official',
                  //   },
                  // },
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
                  { value: 'Auto', label: '推荐' },
                  { value: 'Recently', label: '最近' },
                  { value: 'Most Forked', label: '最多收藏' },
                  { value: 'Most Liked', label: '最多点赞' },
                  { value: 'Most Downloaded', label: '最多下载' },
                ],
                value: 'Auto',
              },
              {
                type: 'multi-select',
                key: 'model_filter',
                label: '筛选',
                value: {
                  model_types: ['Workflow'],
                  base_models: [],
                  selected_model_types: [],
                },
                subsets: [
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
      {
        id: 'models',
        label: '模型',
        icon: modelIconElement,
        tabs: [
          {
            id: 'models',
            label: '模型',
            active: true,
          },
        ],
        subtitle: '浏览所有模型',
        filterConfigs: {
          models: {
            models: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'models',
                tabs: [
                  {
                    id: 'models',
                    label: '社区模型',
                    value: {},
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
                  model_types: [],
                  base_models: [],
                  selected_model_types: [],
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
      {
        id: 'my',
        label: '个人中心',
        icon: myIconElement,
        tabs: [
          {
            id: 'my',
            label: '我发布的',
            active: true,
          },
          {
            id: 'my_fork',
            label: '我收藏的',
            active: false,
          },
        ],
        subtitle: '查看我的内容',
        filterConfigs: {
          my: {
            workflow: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'workflow',
                tabs: [
                  {
                    id: 'workflow',
                    label: '工作流',
                    value: {
                      model_filter: {
                        model_types: ['Workflow'],
                        base_models: [],
                        selected_model_types: [],
                      },
                      model_filter_subsets: ['base_models'],
                    },
                  },
                  {
                    id: 'models',
                    label: '模型',
                    value: {
                      model_filter: {
                        model_types: [],
                        base_models: [],
                        selected_model_types: [],
                      },
                    },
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
                  model_types: ['Workflow'],
                  base_models: [],
                  selected_model_types: [],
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
            models: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'models',
                tabs: [
                  {
                    id: 'workflow',
                    label: '工作流',
                    value: {
                      model_filter: {
                        model_types: ['Workflow'],
                        base_models: [],
                        selected_model_types: [],
                      },
                      model_filter_subsets: ['base_models'],
                    },
                  },
                  {
                    id: 'models',
                    label: '模型',
                    value: {
                      model_filter: {
                        model_types: [],
                        base_models: [],
                        selected_model_types: [],
                      },
                    },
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
                  model_types: [
                    'LoRA',
                    'Controlnet',
                    'Checkpoint',
                    'VAE',
                    'UNet',
                    'CLIP',
                    'Upscaler',
                    'Detection',
                    'Other',
                  ],
                  base_models: [],
                  selected_model_types: [],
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
          my_fork: {
            workflow: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'workflow',
                tabs: [
                  {
                    id: 'workflow',
                    label: '工作流',
                    value: {
                      model_filter: {
                        model_types: ['Workflow'],
                        base_models: [],
                        selected_model_types: [],
                      },
                      model_filter_subsets: ['base_models'],
                    },
                  },
                  {
                    id: 'models',
                    label: '模型',
                    value: {
                      model_filter: {
                        model_types: [],
                        base_models: [],
                        selected_model_types: [],
                      },
                    },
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
                  model_types: ['Workflow'],
                  base_models: [],
                  selected_model_types: [],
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
            models: [
              {
                type: 'tabs',
                key: 'tabs',
                label: 'Tabs',
                defaultValue: 'models',
                tabs: [
                  {
                    id: 'workflow',
                    label: '工作流',
                    value: {
                      model_filter: {
                        model_types: ['Workflow'],
                        base_models: [],
                        selected_model_types: [],
                      },
                      model_filter_subsets: ['base_models'],
                    },
                  },
                  {
                    id: 'models',
                    label: '模型',
                    value: {
                      model_filter: {
                        model_types: [],
                        base_models: [],
                        selected_model_types: [],
                      },
                    },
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
                  model_types: [
                    'LoRA',
                    'Controlnet',
                    'Checkpoint',
                    'VAE',
                    'UNet',
                    'CLIP',
                    'Upscaler',
                    'Detection',
                    'Other',
                  ],
                  base_models: [],
                  selected_model_types: [],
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
    ];
  }

  /** 从 filters 中提取 model_types */
  private extractModelTypes(filters: Record<string, any>): string[] {
    if (!filters.model_filter) return [];

    if (Array.isArray(filters.model_filter)) {
      return filters.model_filter;
    }

    if (typeof filters.model_filter === 'object') {
      if (Array.isArray(filters.model_filter.model_types)) {
        return filters.model_filter.model_types;
      }
      if (Array.isArray(filters.model_filter.selected_model_types)) {
        return filters.model_filter.selected_model_types;
      }
    }

    return [];
  }

  /** 从 filters 中提取 base_models */
  private extractBaseModels(filters: Record<string, any>): string[] {
    if (
      filters.model_filter &&
      typeof filters.model_filter === 'object' &&
      Array.isArray(filters.model_filter.base_models)
    ) {
      return filters.model_filter.base_models;
    }

    if (Array.isArray(filters.base_models)) {
      return filters.base_models;
    }

    return [];
  }

  /** 从 filters 中提取 has_draft */
  private extractHasDraft(filters: Record<string, any>): string | undefined {
    if (
      filters.model_filter &&
      typeof filters.model_filter === 'object' &&
      Array.isArray(filters.model_filter.has_draft) &&
      filters.model_filter.has_draft.length > 0
    ) {
      return filters.model_filter.has_draft[0];
    }

    if (filters.has_draft) {
      return filters.has_draft;
    }

    return undefined;
  }

  /** 根据 tab 和 filterTabId 确定默认的 model_types */
  private getDefaultModelTypes(tab: string, filterTabId?: string): string[] {
    if (tab === 'my' || tab === 'my_fork') {
      if (filterTabId === 'workflow') {
        return ['Workflow'];
      } else {
        return [
          'LoRA',
          'Controlnet',
          'Checkpoint',
          'VAE',
          'UNet',
          'CLIP',
          'Upscaler',
          'Detection',
          'Other',
        ];
      }
    } else if (tab === 'models') {
      return [
        'LoRA',
        'Controlnet',
        'Checkpoint',
        'VAE',
        'UNet',
        'CLIP',
        'Upscaler',
        'Detection',
        'Other',
      ];
    } else if (tab === 'publicity') {
      return ['Workflow'];
    }

    return [];
  }

  /** 获取列表数据 */
  async fetchList(tab: string, page: number, filters: Record<string, any>): Promise<ListData> {
    let apiUrl = '/x/v1/bizy_models/official';
    if (tab === 'publicity' || tab === 'models') {
      if (filters.tabs === 'official') {
        apiUrl = `/x/v1/bizy_models/official`;
      } else {
        apiUrl = `/x/v1/bizy_models/community`;
      }
    } else if (tab === 'my' || tab === 'my_fork') {
      apiUrl = `/x/v1/bizy_models/${tab}`;
    }

    const keyword = filters.keyword;
    const sort = filters.sort;
    const filterTabId = filters.tabs;

    const modelTypes = this.extractModelTypes(filters);
    const baseModels = this.extractBaseModels(filters);
    const hasDraft = this.extractHasDraft(filters);

    const defaultModelTypes = this.getDefaultModelTypes(tab, filterTabId);
    const finalModelTypes = modelTypes.length > 0 ? modelTypes : defaultModelTypes;

    const param: Record<string, any> = {
      current: page.toString(),
      page_size: '28',
      keyword: keyword,
      sort: sort,
      model_types: finalModelTypes,
      base_models: baseModels,
    };

    if (hasDraft !== undefined) {
      param.has_draft = hasDraft;
    }

    try {
      const response = await clientFetch(apiUrl, {
        method: 'GET',
        param,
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

  /** 处理选择结果：Workflow 替换工作流，其他添加节点 */
  handleSelect(item: ListItem): ActionResult {
    const model = item.metadata?.model as Model;
    const version = item.metadata?.version;

    if (!model || !version) {
      throw new Error('Invalid model or version data');
    }

    if (model.type === 'Workflow') {
      return {
        actionType: ActionType.REPLACE_WORKFLOW,
        data: {
          modelId: model.id,
          versionId: version.id,
          version: version,
          model: model,
        },
      };
    } else {
      return {
        actionType: ActionType.ADD_NODE,
        data: {
          modelName: model.name,
          modelType: model.type,
          versionId: version.id,
        },
      };
    }
  }

  getActionLabel(item: ListItem): string {
    const model = item.metadata?.model as Model;
    if (model?.type === 'Workflow') {
      return '加载';
    }
    return '添加节点';
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  shouldShowDetail(_item: ListItem): boolean {
    return true;
  }
}
