/**
 * Model Options 工具函数
 */

// ModelItem 接口定义（与组件中的保持一致）
export interface ModelItem {
  id: number;
  displayName: string; // 显示的别名
  modelName: string; // 实际模型名
  modelVersionId?: number; // 模型版本ID
  thumbnail?: string; // 缩略图URL
}

// ModelOptions 接口定义
export interface ModelOptions {
  values: string[]; // displayName 数组
  display_name_map: Record<string, string>; // { displayName: modelName }
  model_version_map: Record<string, number>; // { displayName: modelVersionId }
}

/**
 * 解析和规范化 options（处理字符串 JSON）
 * @param options - 可能是字符串、对象或 null/undefined
 * @returns 规范化后的 ModelOptions 对象，如果输入无效则返回 null
 */
export function parseModelOptions(options: any): ModelOptions | null {
  if (!options) return null;

  let parsedOptions = options;
  if (typeof parsedOptions === 'string') {
    try {
      parsedOptions = JSON.parse(parsedOptions);
    } catch (e) {
      console.error('Failed to parse model options:', e);
      return null;
    }
  }

  if (typeof parsedOptions !== 'object' || parsedOptions === null) {
    return null;
  }

  return normalizeModelOptions(parsedOptions);
}

/**
 * 规范化 ModelOptions，确保所有必需字段存在
 * @param options - 部分或完整的 options 对象
 * @returns 规范化后的 ModelOptions 对象
 */
export function normalizeModelOptions(options: any): ModelOptions {
  const normalized: ModelOptions = {
    values: Array.isArray(options?.values) ? options.values : [],
    display_name_map:
      options?.display_name_map && typeof options.display_name_map === 'object'
        ? options.display_name_map
        : {},
    model_version_map:
      options?.model_version_map && typeof options.model_version_map === 'object'
        ? // 确保 model_version_map 的值是数字类型
          Object.fromEntries(
            Object.entries(options.model_version_map).map(([key, value]) => [
              key,
              typeof value === 'number' ? value : Number(value),
            ])
          )
        : {},
  };

  return normalized;
}

/**
 * 验证 displayName 是否重复
 * @param options - 当前的 ModelOptions
 * @param displayName - 要检查的 displayName
 * @param excludeDisplayName - 排除的 displayName（用于更新时排除自身）
 * @returns 如果重复返回 true，否则返回 false
 */
export function isDisplayNameDuplicate(
  options: ModelOptions,
  displayName: string,
  excludeDisplayName?: string
): boolean {
  // 检查 displayName 是否已存在于 display_name_map 中（排除自身）
  if (options.display_name_map[displayName] && displayName !== excludeDisplayName) {
    return true;
  }
  return false;
}

/**
 * 添加/更新模型映射到 options（自动去重）
 * @param options - 当前的 ModelOptions
 * @param item - 要添加的 ModelItem
 * @param skipDuplicateCheck - 是否跳过 displayName 重复检查（默认 false）
 * @returns 更新后的 ModelOptions，如果 displayName 重复则抛出错误
 * @throws {Error} 如果 displayName 重复且 skipDuplicateCheck 为 false
 */
export function addModelToOptions(
  options: ModelOptions,
  item: ModelItem,
  skipDuplicateCheck: boolean = false
): ModelOptions {
  const updated = { ...options };
  updated.display_name_map = { ...updated.display_name_map };
  updated.model_version_map = { ...updated.model_version_map };
  updated.values = [...updated.values];

  // 如果存在 modelVersionId，先检查是否已存在，如果存在则先删除
  let existingDisplayNameForVersion: string | undefined = undefined;
  if (item.modelVersionId !== undefined && item.modelVersionId !== null) {
    const existingDisplayNames: string[] = [];
    for (const [displayName, versionId] of Object.entries(updated.model_version_map)) {
      if (
        String(versionId) === String(item.modelVersionId) ||
        Number(versionId) === item.modelVersionId
      ) {
        existingDisplayNames.push(displayName);
        // 记录第一个找到的 displayName（用于后续的重复检查排除）
        if (existingDisplayNameForVersion === undefined) {
          existingDisplayNameForVersion = displayName;
        }
      }
    }

    // 如果存在，先删除旧的映射
    existingDisplayNames.forEach(displayName => {
      delete updated.model_version_map[displayName];
      delete updated.display_name_map[displayName];
      updated.values = updated.values.filter(v => v !== displayName);
    });
  }

  // 检查 displayName 是否重复（排除通过 modelVersionId 找到的旧 displayName）
  if (
    !skipDuplicateCheck &&
    isDisplayNameDuplicate(updated, item.displayName, existingDisplayNameForVersion)
  ) {
    throw new Error(`显示名称 "${item.displayName}" 已存在，请使用不同的名称`);
  }

  // 添加
  updated.display_name_map[item.displayName] = item.modelName;
  if (item.modelVersionId !== undefined && item.modelVersionId !== null) {
    updated.model_version_map[item.displayName] = item.modelVersionId;
  }
  if (!updated.values.includes(item.displayName)) {
    updated.values.push(item.displayName);
  }

  return updated;
}

/**
 * 从 options 中删除模型映射
 * @param options - 当前的 ModelOptions
 * @param modelName - 要删除的模型名（modelName）
 * @returns 更新后的 ModelOptions
 */
export function removeModelFromOptions(options: ModelOptions, modelName: string): ModelOptions {
  const updated = { ...options };
  updated.display_name_map = { ...updated.display_name_map };
  updated.model_version_map = { ...updated.model_version_map };

  const displayNamesToDelete: string[] = [];
  for (const [displayName, mappedModelName] of Object.entries(updated.display_name_map)) {
    if (mappedModelName === modelName) {
      displayNamesToDelete.push(displayName);
    }
  }

  displayNamesToDelete.forEach(displayName => {
    delete updated.display_name_map[displayName];
    delete updated.model_version_map[displayName];
  });

  updated.values = updated.values.filter(
    displayName => !displayNamesToDelete.includes(displayName)
  );

  return updated;
}

/**
 * 根据 modelList 同步 options 的 values 和映射
 * 注意：此函数假设 modelList 中的 displayName 已经在编辑时验证过不重复
 * @param options - 当前的 ModelOptions
 * @param modelList - ModelItem 数组
 * @returns 同步后的 ModelOptions
 */
export function syncOptionsWithModelList(
  options: ModelOptions,
  modelList: ModelItem[]
): ModelOptions {
  const updated: ModelOptions = {
    values: [],
    display_name_map: {},
    model_version_map: {},
  };

  modelList.forEach(item => {
    const displayName = item.displayName || item.modelName;
    const modelName = item.modelName;
    const modelVersionId = item.modelVersionId;

    updated.display_name_map[displayName] = modelName || '';

    updated.model_version_map[displayName] = modelVersionId || 0;

    updated.values.push(displayName);
  });

  return updated;
}

/**
 * 根据 modelVersionId 查找 displayName
 * @param options - ModelOptions
 * @param modelVersionId - 模型版本ID
 * @returns 对应的 displayName，如果未找到则返回 undefined
 */
export function findDisplayNameByVersionId(
  options: ModelOptions,
  modelVersionId: number
): string | undefined {
  for (const [displayName, versionId] of Object.entries(options.model_version_map)) {
    if (String(versionId) === String(modelVersionId) || Number(versionId) === modelVersionId) {
      return displayName;
    }
  }
  return undefined;
}

/**
 * 根据 displayName 查找 modelName
 * @param options - ModelOptions
 * @param displayName - 显示名称
 * @returns 对应的 modelName，如果未找到则返回 undefined
 */
export function findModelNameByDisplayName(
  options: ModelOptions,
  displayName: string
): string | undefined {
  return options.display_name_map[displayName];
}

/**
 * 初始化新的 ModelOptions 对象
 * @param fieldValue - 模型名（modelName），可选
 * @param modelVersionId - 模型版本ID，可选
 * @param displayName - 显示名称，可选（如果不提供则使用 fieldValue）
 * @returns 初始化后的 ModelOptions
 */
export function initModelOptions(
  fieldValue?: string,
  modelVersionId?: number | string,
  displayName?: string
): ModelOptions {
  const options: ModelOptions = {
    values: [],
    display_name_map: {},
    model_version_map: {},
  };

  if (fieldValue) {
    const finalDisplayName = displayName || fieldValue;
    options.display_name_map[finalDisplayName] = fieldValue;

    if (modelVersionId !== undefined && modelVersionId !== null) {
      const numVersionId =
        typeof modelVersionId === 'number' ? modelVersionId : Number(modelVersionId);
      if (!isNaN(numVersionId)) {
        options.model_version_map[finalDisplayName] = numVersionId;
      }
    }

    // values 应该存储 displayName
    options.values = [finalDisplayName];
  }

  return options;
}

/**
 * 从 ModelOptions 解析出 ModelItem 数组
 * @param options - ModelOptions
 * @returns ModelItem 数组
 */
export function parseModelListFromOptions(options: ModelOptions): ModelItem[] {
  const uniqueModelMap = new Map<number, ModelItem>();
  const usedModelVersionIds = new Set<number>();
  let fallbackId = Date.now();

  options.values.forEach((displayName: string) => {
    const modelName = options.display_name_map[displayName] || displayName;
    const modelVersionId = options.model_version_map[displayName];

    // 根据 modelVersionId 去重
    if (
      modelVersionId !== undefined &&
      modelVersionId !== null &&
      usedModelVersionIds.has(modelVersionId)
    ) {
      return;
    }

    const id =
      modelVersionId !== undefined && modelVersionId !== null ? modelVersionId : fallbackId++;

    if (modelVersionId !== undefined && modelVersionId !== null) {
      usedModelVersionIds.add(modelVersionId);
    }

    uniqueModelMap.set(id, {
      id: id,
      displayName: displayName,
      modelName: modelName,
      modelVersionId: modelVersionId,
    });
  });

  return Array.from(uniqueModelMap.values());
}

/**
 * 根据 modelVersionId 从 options 中查找并创建 ModelItem
 * @param options - ModelOptions
 * @param modelVersionId - 模型版本ID
 * @returns ModelItem，如果未找到则返回 undefined
 */
export function findModelItemByVersionId(
  options: ModelOptions,
  modelVersionId: number
): ModelItem | undefined {
  const displayName = findDisplayNameByVersionId(options, modelVersionId);
  if (!displayName) return undefined;

  const modelName = findModelNameByDisplayName(options, displayName);
  if (!modelName) return undefined;

  return {
    id: modelVersionId,
    displayName: displayName,
    modelName: modelName,
    modelVersionId: modelVersionId,
  };
}

/**
 * 根据 modelName 查找 displayName
 * @param options - ModelOptions
 * @param modelName - 模型名
 * @returns 对应的 displayName，如果未找到则返回 undefined
 */
export function findDisplayNameByModelName(
  options: ModelOptions,
  modelName: string
): string | undefined {
  for (const [displayName, mappedModelName] of Object.entries(options.display_name_map)) {
    if (mappedModelName === modelName) {
      return displayName;
    }
  }
  return undefined;
}

/**
 * 更新模型选项并设置默认值
 * @param existingOptions - 现有的 options（可能是字符串、对象或 null/undefined）
 * @param newModelName - 新的模型名
 * @param newModelVersionId - 新的模型版本ID（可选）
 * @param iframeOptions - 从 iframe 获取的 options（可选，可能包含 displayName 信息）
 * @param fallbackModelVersionId - 备用 modelVersionId（如果 newModelVersionId 未提供时使用）
 * @returns 更新后的 options 对象和最终的 modelVersionId
 */
export function updateModelOptionsWithDefault(
  existingOptions: any,
  newModelName: string,
  newModelVersionId?: number,
  iframeOptions?: any,
  fallbackModelVersionId?: number
): { options: ModelOptions; modelVersionId?: number } {
  // 解析和规范化现有的 options
  const parsedExisting = parseModelOptions(existingOptions) || normalizeModelOptions({});

  // 解析 iframe options
  const parsedIframe = parseModelOptions(iframeOptions) || normalizeModelOptions({});

  // 确定最终的 modelVersionId
  let finalModelVersionId: number | undefined = newModelVersionId;
  if (finalModelVersionId === undefined) {
    finalModelVersionId = fallbackModelVersionId;
  }

  // 更新 options
  let updatedOptions = { ...parsedExisting };

  if (newModelName) {
    // 如果有 modelVersionId，先查找是否已存在相同的 modelVersionId
    let existingDisplayNameForVersion: string | undefined = undefined;
    if (finalModelVersionId !== undefined) {
      existingDisplayNameForVersion = findDisplayNameByVersionId(
        updatedOptions,
        finalModelVersionId
      );
    }

    // 检查现有 options 是否已有该 model_version_id
    if (finalModelVersionId !== undefined && existingDisplayNameForVersion) {
      // 如果已存在该 model_version_id，保留原有的 displayName，不添加新数据
      // 只需要确保它在 values 的第一个位置，并更新 model_version_id
      const existingDisplayName = existingDisplayNameForVersion;

      // 确保 displayName 在 values 的第一个位置
      updatedOptions.values = updatedOptions.values.filter(v => v !== existingDisplayName);
      updatedOptions.values = [existingDisplayName, ...updatedOptions.values];

      // 更新 model_version_id
      (updatedOptions as any).model_version_id = finalModelVersionId;
    } else {
      // 如果没有该 model_version_id，添加新数据，displayName 为模型名
      // 查找 iframe 中的 displayName（通过 modelName）
      let iframeDisplayName: string | undefined = undefined;
      if (parsedIframe.display_name_map) {
        iframeDisplayName = findDisplayNameByModelName(parsedIframe, newModelName);
      }

      // 确定最终的 displayName（优先级：iframe > existingDisplayName > newModelName）
      let finalDisplayName: string = newModelName;
      if (iframeDisplayName) {
        finalDisplayName = iframeDisplayName;
      } else {
        // 尝试从现有 options 中查找（通过 modelName）
        const existingDisplayName = findDisplayNameByModelName(updatedOptions, newModelName);
        if (existingDisplayName) {
          finalDisplayName = existingDisplayName;
        }
      }

      // 如果有 modelVersionId，使用 addModelToOptions 来添加新数据
      if (finalModelVersionId !== undefined) {
        // 创建 ModelItem
        const modelItem: ModelItem = {
          id: finalModelVersionId,
          displayName: finalDisplayName,
          modelName: newModelName,
          modelVersionId: finalModelVersionId,
        };

        // 使用 addModelToOptions 添加新数据（自动去重）
        updatedOptions = addModelToOptions(updatedOptions, modelItem, true);

        // 确保 displayName 在 values 的第一个位置
        updatedOptions.values = updatedOptions.values.filter(v => v !== finalDisplayName);
        updatedOptions.values = [finalDisplayName, ...updatedOptions.values];

        // 更新 model_version_id
        (updatedOptions as any).model_version_id = finalModelVersionId;
      } else {
        // 没有 modelVersionId 的情况（向后兼容）
        // 确保 display_name_map 中有映射
        if (!updatedOptions.display_name_map[finalDisplayName]) {
          updatedOptions.display_name_map[finalDisplayName] = newModelName;
        }

        // 确保 displayName 在 values 的第一个位置
        updatedOptions.values = updatedOptions.values.filter(v => v !== finalDisplayName);
        updatedOptions.values = [finalDisplayName, ...updatedOptions.values];
      }
    }
  }

  // 如果还没有确定 finalModelVersionId，尝试从 options 中获取
  if (finalModelVersionId === undefined && newModelName) {
    const displayNameForLookup = findDisplayNameByModelName(updatedOptions, newModelName);
    if (displayNameForLookup && updatedOptions.model_version_map[displayNameForLookup]) {
      finalModelVersionId = updatedOptions.model_version_map[displayNameForLookup];
    }
  }

  return {
    options: updatedOptions,
    modelVersionId: finalModelVersionId,
  };
}
