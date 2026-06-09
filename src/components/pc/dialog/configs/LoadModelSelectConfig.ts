'use client';

import { ModelSelectConfig } from './ModelSelectConfig';
import { DialogConfig, ListData } from './BaseConfig';

/**
 * ModelSelectConfig 的子类，专用于 load_model 组件场景。
 *
 * 将模型类型和基础模型的约束存储在子类的私有字段中，
 * 不会被 DialogContent 的 initialize(dialogConfig) 调用覆盖。
 *
 * - getConfig()：只展示被允许的模型类型和基础模型选项，并自动预选
 * - fetchList()：在 API 层面始终强制只查询被允许的类型
 */
export class LoadModelSelectConfig extends ModelSelectConfig {
  /** 存储约束，不会被 initialize 覆盖 */
  private _allowedModelTypes: string[] = [];
  private _allowedBaseModels: string[] = [];

  /**
   * 设置约束条件，应在 initialize() 之前调用。
   * 这些字段存在于子类中，与父类的 this.config 完全隔离。
   */
  setConstraints(allowedModelTypes: string[], allowedBaseModels: string[]) {
    this._allowedModelTypes = allowedModelTypes || [];
    this._allowedBaseModels = allowedBaseModels || [];
  }

  /** 重写 getConfig，限制筛选选项并自动预选 */
  getConfig(): DialogConfig {
    const baseConfig = super.getConfig();

    // 如果没有任何约束，直接返回原配置
    if (this._allowedModelTypes.length === 0 && this._allowedBaseModels.length === 0) {
      return baseConfig;
    }

    // 遍历所有 groups -> contents -> filterConfigs，修改 multi-select 的筛选配置
    const modifiedGroups = baseConfig.groups.map(group => ({
      ...group,
      contents: group.contents.map(content => ({
        ...content,
        filterConfigs: this._modifyFilterConfigs(content.filterConfigs),
      })),
    }));

    return { groups: modifiedGroups };
  }

  /** 修改 filterConfigs 中所有 multi-select 的 model_filter 配置 */
  private _modifyFilterConfigs(
    filterConfigs: Record<string, Record<string, any[]>>
  ): Record<string, Record<string, any[]>> {
    const modified: Record<string, Record<string, any[]>> = {};

    for (const contentTab of Object.keys(filterConfigs)) {
      modified[contentTab] = {};
      for (const filterTab of Object.keys(filterConfigs[contentTab])) {
        modified[contentTab][filterTab] = filterConfigs[contentTab][filterTab].map(
          (filterConfig: any) => {
            if (filterConfig.type === 'multi-select' && filterConfig.key === 'model_filter') {
              return this._constrainMultiSelectFilter(filterConfig);
            }
            return filterConfig;
          }
        );
      }
    }

    return modified;
  }

  /** 对单个 multi-select filter 应用约束 */
  private _constrainMultiSelectFilter(filter: any): any {
    const newFilter = { ...filter };

    // 复制 subsets 并限制选项
    if (newFilter.subsets) {
      newFilter.subsets = newFilter.subsets.map((subset: any) => {
        if (subset.key === 'model_types' && this._allowedModelTypes.length > 0) {
          // 只保留被允许的模型类型选项
          const allowedLower = this._allowedModelTypes.map(t => t.toLowerCase());
          return {
            ...subset,
            options: subset.options.filter((opt: any) =>
              allowedLower.includes(String(opt.value).toLowerCase())
            ),
          };
        }
        if (subset.key === 'base_models' && this._allowedBaseModels.length > 0) {
          // 只保留被允许的基础模型选项
          const allowedLower = this._allowedBaseModels.map(t => t.toLowerCase());
          return {
            ...subset,
            options: subset.options.filter((opt: any) =>
              allowedLower.includes(String(opt.value).toLowerCase())
            ),
          };
        }
        return subset;
      });
    }

    // 设置默认已选值为约束值（自动预选）
    newFilter.value = {
      model_types:
        this._allowedModelTypes.length > 0
          ? [...this._allowedModelTypes]
          : filter.value?.model_types || [],
      base_models:
        this._allowedBaseModels.length > 0
          ? [...this._allowedBaseModels]
          : filter.value?.base_models || [],
    };

    return newFilter;
  }

  /** 重写 fetchList，在 API 层面始终强制约束 */
  async fetchList(tab: string, page: number, filters: Record<string, any>): Promise<ListData> {
    // 深拷贝 filters，避免修改原始对象
    const constrainedFilters = JSON.parse(JSON.stringify(filters));

    // 强制覆盖 model_types
    if (this._allowedModelTypes.length > 0) {
      if (constrainedFilters.model_filter && typeof constrainedFilters.model_filter === 'object') {
        constrainedFilters.model_filter.model_types = [...this._allowedModelTypes];
      } else {
        constrainedFilters.model_filter = {
          ...(constrainedFilters.model_filter || {}),
          model_types: [...this._allowedModelTypes],
        };
      }
    }

    // 强制覆盖 base_models
    if (this._allowedBaseModels.length > 0) {
      if (constrainedFilters.model_filter && typeof constrainedFilters.model_filter === 'object') {
        constrainedFilters.model_filter.base_models = [...this._allowedBaseModels];
      } else {
        constrainedFilters.model_filter = {
          ...(constrainedFilters.model_filter || {}),
          base_models: [...this._allowedBaseModels],
        };
      }
    }

    return super.fetchList(tab, page, constrainedFilters);
  }
}
