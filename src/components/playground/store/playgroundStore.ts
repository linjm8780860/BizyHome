import { create } from 'zustand';
import { playgroundService } from '@/services/playgroundService';

import {
  calculateImageDimensions,
  mapAssetsToOption,
  buildSubmitPayload,
  restoreTaskParams,
} from './playgroundHelpers';
import { getFieldMaxUploadNum, isComponentVisible } from '../utils/materials';
import {
  PlaygroundPayload,
  ImageResolutionOption,
  ImageResolutionKitPayload,
  PlaygroundListItem,
  UploadedAsset,
  InputMaterialsOption,
  InputField,
} from '../types';
// import type { PlaygroundEnumFieldKey, PlaygroundSwitchFieldKey } from '../constants';

export interface WidgetLifecycle {
  id: string;
  submitEnabled: () => boolean;
  isValid: () => { valid: boolean; message?: string };
  beforeSubmit?: () => Promise<void> | void;
  afterSubmit?: () => Promise<void> | void;
}

export interface PlaygroundState {
  // === 状态 ===
  taskType: 'image' | 'video';
  models: PlaygroundListItem[];
  isLoadingModels: boolean;
  schema: PlaygroundListItem | null;
  formData: Partial<PlaygroundPayload>;
  uiState: {
    activeLayoutId: string;
    isTranslating: boolean;
    isUploadingMaterials: boolean;
    isSubmitting: boolean;
  };
  assets: UploadedAsset[];
  widgetRegistry: Map<string, WidgetLifecycle>;

  // === 操作 (Actions) ===
  setTaskType: (type: 'image' | 'video') => void;
  setModels: (models: PlaygroundListItem[]) => void;
  setIsLoadingModels: (loading: boolean) => void;
  setSchema: (newSchema: PlaygroundListItem | null) => void;
  setActiveLayoutId: (id: string) => void;
  addAsset: (asset: UploadedAsset) => void;
  updateAsset: (id: string, updates: Partial<UploadedAsset>) => void;
  removeAsset: (id: string) => void;
  syncMaterialPayload: () => void;

  setPrompt: (text: string) => void;
  setOptimizePrompt: (enabled: boolean) => void;
  setDoublePromptSubject: (text: string) => void;
  setDoublePromptAssist: (text: string) => void;

  setImageResolutionKit: (
    resolution: string,
    ratio: string | undefined,
    options: ImageResolutionOption[]
  ) => void;
  setVideoResolutionKit: (resolution: string, ratio: string, audioGeneration?: boolean) => void;
  setCustomImageSize: (width: number | string, height: number | string) => void;
  /** 锁定状态下修改 W/H 时，按比例联动另一边 */
  setImageDimensionsWithRatio: (
    resolution: string,
    ratio: string,
    width: number | string,
    height: number | string
  ) => void;

  setOutputNum: (num: number) => void;
  setEnumField: (key: string, value: string | number) => void;
  setSizeCustomizer: (width: number, height: number) => void;
  setSwitchField: (key: string, value: boolean) => void;

  setVideoDuration: (duration: number) => void;
  registerWidget: (id: string, lifecycle: WidgetLifecycle) => void;
  unregisterWidget: (id: string) => void;
  resetFormData: () => void;
  clearDraftState: () => void;
  getSubmitPayload: () => Record<string, any>;
  restoreFromTask: (task: any) => Promise<boolean>;
  triggerSubmit: () => Promise<void>;
}

/**
 * 根据当前选择的模态（activeLayoutId）过滤并初始化/更新各显隐组件的默认值
 */
function initializeFormDataForLayout(
  schema: PlaygroundListItem | null,
  activeLayoutId: string,
  currentFormData: Partial<PlaygroundPayload>
): Partial<PlaygroundPayload> {
  if (!schema) return currentFormData;
  const nextFormData = { ...currentFormData };

  // 内部辅助方法，获取与当前 layoutId 绑定的且可见的组件配置
  const findConfig = (compName: string) => {
    return schema?.payloads?.find(
      (p: any) => p.component === compName && isComponentVisible(p, activeLayoutId)
    )?.config;
  };

  const imageResKitConfig = findConfig('image_resolution_kit');
  if (imageResKitConfig?.default_values) {
    const { resolution, ratio } = imageResKitConfig.default_values;
    const optBucket =
      imageResKitConfig.options?.find((o: any) => o.value === resolution) ||
      imageResKitConfig.options?.[0];
    const ratioSizes = optBucket?.ratio_sizes || [];
    let finalRatio = ratio;
    if (ratioSizes.length === 1) {
      finalRatio = ratioSizes[0].value;
    } else {
      const ratioExists = ratioSizes.some((r: any) => r.value === ratio);
      if (!ratioExists && ratioSizes.length > 0) {
        finalRatio = ratioSizes[0].value;
      }
    }

    const isAuto = ratioSizes.some((r: any) => r.value === finalRatio && r.auto);
    const dims = !isAuto
      ? calculateImageDimensions(
          optBucket?.value || resolution,
          finalRatio,
          imageResKitConfig.options
        )
      : {};
    nextFormData.image_resolution_kit = {
      resolution: optBucket?.value || resolution,
      ratio: finalRatio,
      ...dims,
    };
  } else {
    delete nextFormData.image_resolution_kit;
  }

  const videoResKitConfig = findConfig('video_resolution_kit');
  if (videoResKitConfig?.default_values) {
    const { resolution, ratio, audio_generation } = videoResKitConfig.default_values;
    const optBucket =
      videoResKitConfig.options?.find((o: any) => o.value === resolution) ||
      videoResKitConfig.options?.[0];
    const ratioSizes = optBucket?.ratio_sizes || [];
    let finalRatio = ratio;
    if (ratioSizes.length === 1) {
      finalRatio = ratioSizes[0].value;
    } else {
      const ratioExists = ratioSizes.some((r: any) => r.value === ratio);
      if (!ratioExists && ratioSizes.length > 0) {
        finalRatio = ratioSizes[0].value;
      }
    }

    nextFormData.video_resolution_kit = {
      resolution: optBucket?.value || resolution,
      ratio: finalRatio,
      audio_generation: audio_generation ?? false,
    };
  } else {
    delete nextFormData.video_resolution_kit;
  }

  const outputNumConfig = findConfig('output_num');
  if (outputNumConfig?.default_value !== undefined) {
    nextFormData.num = outputNumConfig.default_value;
  } else {
    delete nextFormData.num;
  }

  const videoDurationConfig = findConfig('video_duration');
  if (videoDurationConfig?.default_value !== undefined) {
    nextFormData.video_duration = { duration: videoDurationConfig.default_value };
  } else {
    delete nextFormData.video_duration;
  }

  const prompterConfig = findConfig('prompter');
  if (prompterConfig?.advanced_config?.optimizer?.enable) {
    nextFormData.optimize_prompt = true;
  } else {
    nextFormData.optimize_prompt = false;
  }

  const ENUM_FIELDS = [
    'frames',
    'fps',
    'aspect_ratio',
    'image_resolution',
    'video_resolution',
  ] as const;
  ENUM_FIELDS.forEach(key => {
    const config = findConfig(key);
    if (config?.default_value !== undefined) {
      nextFormData[key] = { value: config.default_value };
    } else {
      delete nextFormData[key];
    }
  });

  const SWITCH_FIELDS = ['web_search'] as const;
  SWITCH_FIELDS.forEach(key => {
    const config = findConfig(key);
    if (config?.default_value !== undefined) {
      nextFormData[key] = { value: !!config.default_value };
    } else {
      delete nextFormData[key];
    }
  });

  const sizeCustomizerConfig = findConfig('size_customizer');
  if (sizeCustomizerConfig?.width && sizeCustomizerConfig?.height) {
    nextFormData.size_customizer = {
      width: sizeCustomizerConfig.width.default_value,
      height: sizeCustomizerConfig.height.default_value,
    };
  } else {
    delete nextFormData.size_customizer;
  }

  // 查找并初始化/清理 additional_settings 的子组件
  const additionalSettingsPayload = schema?.payloads?.find(
    (p: any) => p.component === 'additional_settings' && isComponentVisible(p, activeLayoutId)
  );
  const additionalSettingsConfig = additionalSettingsPayload?.config;
  const nfd = nextFormData as any;
  if (
    additionalSettingsConfig &&
    !additionalSettingsConfig.forbidden_display &&
    Array.isArray(additionalSettingsConfig.components)
  ) {
    additionalSettingsConfig.components.forEach((comp: any) => {
      const compConfig = comp.config;
      if (compConfig && !compConfig.forbidden_display) {
        if (nfd[comp.name] === undefined && compConfig.default_value !== undefined) {
          nfd[comp.name] = { value: compConfig.default_value };
        }
      } else {
        delete nfd[comp.name];
      }
    });
  } else {
    const allAdditionalSettingsPayload = schema?.payloads?.find(
      (p: any) => p.component === 'additional_settings'
    );
    if (allAdditionalSettingsPayload?.config?.components) {
      allAdditionalSettingsPayload.config.components.forEach((comp: any) => {
        delete nfd[comp.name];
      });
    }
  }

  return nextFormData;
}

export const usePlaygroundStore = create<PlaygroundState>((set, get) => ({
  taskType: 'image',
  models: [],
  isLoadingModels: false,
  schema: null,
  formData: {},
  uiState: {
    activeLayoutId: '',
    isTranslating: false,
    isUploadingMaterials: false,
    isSubmitting: false,
  },
  assets: [],
  widgetRegistry: new Map(),

  setTaskType: type => set({ taskType: type }),
  setModels: models => set({ models }),
  setIsLoadingModels: loading => set({ isLoadingModels: loading }),

  setSchema: (newSchema: PlaygroundListItem | null) => {
    set(state => {
      const nextFormData = { ...state.formData };

      const inputMaterialsConfig = newSchema?.payloads?.find(
        (p: any) => p.component === 'input_materials'
      )?.config;
      let firstLayoutId = state.uiState.activeLayoutId;
      let nextAssets = state.assets;

      if (inputMaterialsConfig?.supported_materials?.[0]) {
        const firstOpt = inputMaterialsConfig.supported_materials[0] as InputMaterialsOption;
        firstLayoutId = firstOpt.widget_id;
        nextAssets = mapAssetsToOption(state.assets, firstOpt);
      } else {
        delete nextFormData.input_materials;
      }

      // 根据实际的默认 Layout ID 初始化各隐显组件的值
      const initializedFormData = initializeFormDataForLayout(
        newSchema,
        firstLayoutId,
        nextFormData
      );

      let nextPrompt = initializedFormData.prompt;
      // Sync prompt and clear mentions on model change to prevent ID mismatch/crash
      if (
        nextPrompt &&
        (nextPrompt.includes('data-type="mention"') || nextPrompt.includes('mention-pill'))
      ) {
        nextPrompt = '';
        initializedFormData.prompt = '';
      }

      return {
        schema: newSchema,
        formData: initializedFormData,
        uiState: { ...state.uiState, activeLayoutId: firstLayoutId },
        assets: nextAssets,
      };
    });
    get().syncMaterialPayload();
  },

  setActiveLayoutId: (id: string) => {
    set(state => {
      const { schema, assets } = state;
      const inputMaterialsConfig = schema?.payloads?.find(
        (p: any) => p.component === 'input_materials'
      )?.config;
      if (!inputMaterialsConfig) return { uiState: { ...state.uiState, activeLayoutId: id } };

      const targetOpt = inputMaterialsConfig.supported_materials.find(
        (m: InputMaterialsOption) => m.widget_id === id
      );
      if (!targetOpt) return { uiState: { ...state.uiState, activeLayoutId: id } };

      let newPrompt = state.formData.prompt;
      // 降级擦除逻辑: 如果切换布局并且当前 prompt 内存在 mention 节点，则清空 prompt 防崩溃
      if (
        newPrompt &&
        (newPrompt.includes('data-type="mention"') || newPrompt.includes('mention-pill'))
      ) {
        newPrompt = '';
      }

      const remappedAssets = mapAssetsToOption(assets, targetOpt);

      // 切换模态时，重新对新模态下可见参数的默认值进行联动初始化/清除
      const updatedFormData = initializeFormDataForLayout(schema, id, {
        ...state.formData,
        prompt: newPrompt,
      });

      return {
        uiState: { ...state.uiState, activeLayoutId: id },
        assets: remappedAssets,
        formData: updatedFormData,
      };
    });
    get().syncMaterialPayload();
  },

  addAsset: (asset: UploadedAsset) => {
    set(state => {
      const added = [...state.assets, asset];
      const inputMaterialsConfig = state.schema?.payloads?.find(
        (p: any) => p.component === 'input_materials'
      )?.config;
      const activeOpt = inputMaterialsConfig?.supported_materials?.find(
        (o: InputMaterialsOption) => o.widget_id === state.uiState.activeLayoutId
      );
      const assets = activeOpt ? mapAssetsToOption(added, activeOpt) : added;
      return { assets };
    });
    get().syncMaterialPayload();
  },

  updateAsset: (id: string, updates: Partial<UploadedAsset>) => {
    set(state => ({
      assets: state.assets.map((a: UploadedAsset) => (a.id === id ? { ...a, ...updates } : a)),
    }));
    get().syncMaterialPayload();
  },

  removeAsset: (id: string) => {
    set(state => {
      const filtered = state.assets.filter((a: UploadedAsset) => a.id !== id);
      const inputMaterialsConfig = state.schema?.payloads?.find(
        (p: any) => p.component === 'input_materials'
      )?.config;
      const activeOpt = inputMaterialsConfig?.supported_materials?.find(
        (o: InputMaterialsOption) => o.widget_id === state.uiState.activeLayoutId
      );
      if (activeOpt?.layout === 'pair') {
        return { assets: filtered };
      }
      const assets = activeOpt ? mapAssetsToOption(filtered, activeOpt) : filtered;
      return { assets };
    });
    get().syncMaterialPayload();
  },

  syncMaterialPayload: () => {
    const state = get();
    const { schema, assets, uiState } = state;
    const inputMaterialsConfig = schema?.payloads?.find(
      (p: any) => p.component === 'input_materials'
    )?.config;
    if (!inputMaterialsConfig || !uiState.activeLayoutId) return;

    const activeOpt = inputMaterialsConfig.supported_materials.find(
      (o: InputMaterialsOption) => o.widget_id === uiState.activeLayoutId
    );
    if (!activeOpt) return;

    const payloadItem: any = {
      layout: activeOpt.layout,
      widget_id: uiState.activeLayoutId,
      inputs: [],
    };

    const doneAssets = mapAssetsToOption(
      assets.filter(a => a.status === 'done'),
      activeOpt
    );
    const fields: InputField[] = activeOpt.input_fields || [];
    const inputs: { images: string[]; videos: string[]; audios: string[] }[] = fields.map(() => ({
      images: [],
      videos: [],
      audios: [],
    }));

    if (activeOpt.layout === 'pair') {
      fields.forEach((field: InputField, fieldIdx: number) => {
        const tag = field.tag || (fieldIdx === 0 ? '首帧' : fieldIdx === 1 ? '尾帧' : undefined);
        const maxNum = getFieldMaxUploadNum(field);
        const slotAssets = doneAssets
          .filter(
            asset =>
              asset.fieldIndex === fieldIdx ||
              (asset.fieldIndex == null && (tag ? asset.refId === tag : true))
          )
          .slice(0, maxNum);

        slotAssets.forEach(asset => {
          if (asset.type === 'video') inputs[fieldIdx].videos.push(asset.url);
          else if (asset.type === 'audio') inputs[fieldIdx].audios.push(asset.url);
          else inputs[fieldIdx].images.push(asset.url);
        });
      });
    } else {
      let assetIndex = 0;
      fields.forEach((field: InputField, fieldIdx: number) => {
        const slot = inputs[fieldIdx];
        const maxNum = getFieldMaxUploadNum(field);
        let used = 0;
        while (assetIndex < doneAssets.length && used < maxNum) {
          const asset = doneAssets[assetIndex];
          const hasUrl =
            slot.images.includes(asset.url) ||
            slot.videos.includes(asset.url) ||
            slot.audios.includes(asset.url);
          if (!hasUrl) {
            if (asset.type === 'video') slot.videos.push(asset.url);
            else if (asset.type === 'audio') slot.audios.push(asset.url);
            else slot.images.push(asset.url);
            used += 1;
          }
          assetIndex += 1;
        }
      });
    }

    payloadItem.inputs = inputs;

    set(state => ({
      formData: { ...state.formData, input_materials: payloadItem },
    }));
  },

  setPrompt: (text: string) => set(state => ({ formData: { ...state.formData, prompt: text } })),
  setOptimizePrompt: (enabled: boolean) =>
    set(state => ({ formData: { ...state.formData, optimize_prompt: enabled } })),

  setDoublePromptSubject: (text: string) =>
    set(state => ({ formData: { ...state.formData, subject_prompt: text } })),
  setDoublePromptAssist: (text: string) =>
    set(state => ({ formData: { ...state.formData, assist_prompt: text } })),

  setImageResolutionKit: (
    resolution: string,
    ratio: string | undefined,
    options: ImageResolutionOption[]
  ) => {
    set(state => {
      const prev = state.formData.image_resolution_kit || {};
      const next: ImageResolutionKitPayload = { ...prev, resolution } as ImageResolutionKitPayload;
      if (ratio === undefined) {
        delete next.ratio;
      } else {
        const optBucket = options.find(o => o.value === resolution);
        const ratioSizes = optBucket?.ratio_sizes || [];
        const ratioExists = ratioSizes.some(rs => rs.value === ratio);
        const finalRatio = ratioExists ? ratio : ratioSizes[0]?.value || ratio;
        next.ratio = finalRatio;
        const isAuto = ratioSizes.some(rs => rs.value === finalRatio && rs.auto);
        if (isAuto) {
          delete next.width;
          delete next.height;
        } else {
          const dims = calculateImageDimensions(resolution, finalRatio, options);
          next.width = dims.width;
          next.height = dims.height;
        }
      }
      return {
        formData: { ...state.formData, image_resolution_kit: next },
      };
    });
  },

  setVideoResolutionKit: (resolution: string, ratio: string, audioGeneration?: boolean) => {
    set(state => {
      const schema = state.schema;
      const activeLayoutId = state.uiState.activeLayoutId;
      const videoResKitConfig = schema?.payloads?.find(
        (p: any) => p.component === 'video_resolution_kit' && isComponentVisible(p, activeLayoutId)
      )?.config;
      const optBucket = videoResKitConfig?.options?.find((o: any) => o.value === resolution);
      const ratioSizes = optBucket?.ratio_sizes || [];
      const ratioExists = ratioSizes.some((rs: any) => rs.value === ratio);
      const finalRatio = ratioExists ? ratio : ratioSizes[0]?.value || ratio;
      return {
        formData: {
          ...state.formData,
          video_resolution_kit: {
            ...state.formData.video_resolution_kit,
            resolution,
            ratio: finalRatio,
            ...(audioGeneration === undefined ? {} : { audio_generation: audioGeneration }),
          },
        },
      };
    });
  },

  setCustomImageSize: (width: number | string, height: number | string) => {
    set(state => {
      const prev = (state.formData.image_resolution_kit || {}) as ImageResolutionKitPayload;
      const next: ImageResolutionKitPayload = {
        resolution: prev.resolution ?? '',
        width,
        height,
      };
      return {
        formData: { ...state.formData, image_resolution_kit: next },
      };
    });
  },

  setImageDimensionsWithRatio: (
    resolution: string,
    ratio: string,
    width: number | string,
    height: number | string
  ) => {
    set(state => ({
      formData: {
        ...state.formData,
        image_resolution_kit: {
          ...state.formData.image_resolution_kit,
          resolution,
          ratio,
          width,
          height,
        },
      },
    }));
  },

  setOutputNum: (num: number) => set(state => ({ formData: { ...state.formData, num } })),

  setSizeCustomizer: (width: number, height: number) => {
    set(state => ({
      formData: { ...state.formData, size_customizer: { width, height } },
    }));
  },

  setEnumField: (key, value) => {
    set(state => ({
      formData: { ...state.formData, [key]: { value } },
    }));
  },

  setSwitchField: (key, value) => {
    set(state => ({
      formData: { ...state.formData, [key]: { value } },
    }));
  },

  setVideoDuration: (duration: number) => {
    set(state => ({
      formData: { ...state.formData, video_duration: { duration } },
    }));
  },

  registerWidget: (id: string, lifecycle: WidgetLifecycle) => {
    set(state => {
      const newRegistry = new Map(state.widgetRegistry);
      newRegistry.set(id, lifecycle);
      return { widgetRegistry: newRegistry };
    });
  },

  unregisterWidget: (id: string) => {
    set(state => {
      const newRegistry = new Map(state.widgetRegistry);
      newRegistry.delete(id);
      return { widgetRegistry: newRegistry };
    });
  },

  resetFormData: () => set({ formData: {}, assets: [], widgetRegistry: new Map() }),

  clearDraftState: () => {
    set(state => ({
      formData: {
        ...state.formData,
        prompt: '',
        subject_prompt: '',
        assist_prompt: '',
      },
      assets: [],
      widgetRegistry: new Map(),
      uiState: {
        ...state.uiState,
        isTranslating: false,
        isUploadingMaterials: false,
        isSubmitting: false,
      },
    }));
    get().syncMaterialPayload();
  },

  getSubmitPayload: () => {
    return buildSubmitPayload(get());
  },

  restoreFromTask: async (task: any) => {
    const { setTaskType, setModels, setIsLoadingModels, setSchema, syncMaterialPayload } = get();
    const targetType = task.media_type === 'VIDEO' ? 'video' : 'image';
    let currentModels = get().models;

    // 1. Switch type and reload models if needed
    if (get().taskType !== targetType || currentModels.length === 0) {
      if (get().taskType !== targetType) {
        setTaskType(targetType);
      }

      // Force-refresh models so that we can find the matching model
      setIsLoadingModels(true);
      try {
        const mediaType = targetType === 'video' ? 'VIDEO' : 'IMAGE';
        currentModels = await playgroundService.getModels(mediaType);
        setModels(currentModels);
      } catch (err) {
        console.error('Failed to fetch models during restoration', err);
        return false;
      } finally {
        setIsLoadingModels(false);
      }
    }

    // 2. Find correct model
    const params =
      typeof task.request_params === 'string'
        ? JSON.parse(task.request_params)
        : task.request_params;
    const modelName = params.model_name;
    const model = currentModels.find(m => m.model_name === modelName);

    if (!model) return false;

    // 3. Set Schema
    setSchema(model);

    // 4. Restore Params
    const restored = restoreTaskParams(task);
    set(state => ({
      formData: { ...state.formData, ...restored.formData },
      assets: restored.assets || state.assets,
      uiState: { ...state.uiState, ...restored.uiState },
    }));

    syncMaterialPayload();

    return true;
  },

  triggerSubmit: async () => {
    const { getSubmitPayload, taskType, schema } = get();
    const payload = getSubmitPayload();

    set(state => ({
      uiState: { ...state.uiState, isSubmitting: true },
    }));

    try {
      const res = await playgroundService.submitTask(payload);

      // 乐观处理：直接将新任务加入历史记录 Store
      try {
        const { usePlaygroundHistoryStore } = await import('./usePlaygroundHistoryStore');
        usePlaygroundHistoryStore.getState().addNewTask({
          id: res.id,
          status: 'Pending',
          created_at: Date.now(),
          media_type: taskType.toUpperCase(),
          request_params: payload,
          playground: schema,
        } as any);
      } catch (e) {
        console.error('Failed to update history store optimistically', e);
      }

      // 提交成功后保留输入内容，仅重置提交状态
      set(state => ({
        uiState: { ...state.uiState, isSubmitting: false },
      }));

      return res as any;
    } catch (e) {
      set(state => ({
        uiState: { ...state.uiState, isSubmitting: false },
      }));
      throw e;
    }
  },
}));
