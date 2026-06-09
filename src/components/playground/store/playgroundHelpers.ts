import {
  formatPromptWithMentions,
  buildAssetsFromInputMaterialPayload,
  decodePromptMentionsToHtml,
} from '../utils/prompt';
import type { ImageResolutionOption, UploadedAsset, InputMaterialsOption } from '../types';
import type { PlaygroundState } from './playgroundStore';
import { isComponentVisible } from '../utils/materials';

export function isAutoRatio(
  ratio: string | undefined,
  options: ImageResolutionOption[],
  resolution?: string
): boolean {
  if (ratio === undefined) return false;
  const optBucket = resolution
    ? options.find(o => o.value === resolution) || options[0]
    : options[0];
  const ratioObj = optBucket?.ratio_sizes?.find(rs => rs.value === ratio);
  return !!ratioObj?.auto;
}

export function calculateImageDimensions(
  resolution: string,
  ratio: string,
  options: ImageResolutionOption[]
): { width?: number; height?: number } {
  const currentOption = options.find(opt => opt.value === resolution);
  if (!currentOption) return {};

  const currentRatioObj = currentOption.ratio_sizes.find(
    (rs: { value: string }) => rs.value === ratio
  );
  if (isAutoRatio(ratio, options, resolution) || !currentRatioObj) return {};

  return {
    width: currentRatioObj.width,
    height: currentRatioObj.height,
  };
}

import { isMaterialTypeSupported, getFieldMaxUploadNum } from '../utils/materials';

export function mapAssetsToOption(
  assets: UploadedAsset[],
  option: InputMaterialsOption
): UploadedAsset[] {
  if (!option?.input_fields || option.input_fields.length === 0 || assets.length === 0) {
    return [];
  }
  // Filter assets based on what the current layout supports (Requested for validation)
  const supportedAssets = assets.filter(asset => isMaterialTypeSupported(asset, option));

  if (supportedAssets.length === 0) return [];

  const fields = option.input_fields;
  const maxTotal = fields.reduce((acc, f) => acc + getFieldMaxUploadNum(f), 0);
  const sliced = supportedAssets.slice(0, maxTotal);

  // single / multiple：都只有一个输入区域，refId 规则一致（有 tag 且单槽用 tag，否则图一图二/视频一视频二）
  if (option.layout === 'single' || option.layout === 'multiple') {
    const field = fields[0];
    const taken = sliced;
    if (getFieldMaxUploadNum(field) === 1 && field.tag) {
      return taken.map(a => ({ ...a, refId: field.tag || a.refId }));
    }
    let imgIdx = 0;
    let vidIdx = 0;
    let audIdx = 0;
    return taken.map(a => {
      if (a.type === 'video') {
        vidIdx += 1;
        return { ...a, refId: `视频${vidIdx}` };
      }
      if (a.type === 'audio') {
        audIdx += 1;
        return { ...a, refId: `音频${audIdx}` };
      }
      imgIdx += 1;
      return { ...a, refId: `图片${imgIdx}` };
    });
  }

  if (option.layout === 'pair') {
    const next: UploadedAsset[] = [];
    const usedIds = new Set<string>();
    const getPairTag = (fieldIndex: number) =>
      fields[fieldIndex]?.tag ||
      (fieldIndex === 0 ? '首帧' : fieldIndex === 1 ? '尾帧' : undefined);
    const buildPairRefId = (
      asset: UploadedAsset,
      field: (typeof fields)[number],
      fieldIndex: number,
      itemIndex: number
    ) => {
      const tag = getPairTag(fieldIndex);
      if (getFieldMaxUploadNum(field) === 1 && tag) {
        return tag;
      }
      if (asset.type === 'audio') return `音频${itemIndex + 1}`;
      if (asset.type === 'video') return `视频${itemIndex + 1}`;
      return tag ? `${tag}${itemIndex + 1}` : `图片${itemIndex + 1}`;
    };

    // 1. Maintain exactly matched refIds to their respective slots
    fields.forEach((field, idx) => {
      const tag = getPairTag(idx);
      const matched = sliced
        .filter(
          a =>
            (a.fieldIndex === idx || (a.fieldIndex == null && a.refId === tag)) &&
            !usedIds.has(a.id)
        )
        .slice(0, getFieldMaxUploadNum(field));
      matched.forEach((m, matchedIndex) => {
        next.push({
          ...m,
          fieldIndex: idx,
          refId: buildPairRefId(m, field, idx, matchedIndex),
        });
        usedIds.add(m.id);
      });
    });

    // 2. Fill empty slots sequentially for assets that didn't have a matching refId
    fields.forEach((field, idx) => {
      const maxNum = getFieldMaxUploadNum(field);
      let currentNum = next.filter(a => a.fieldIndex === idx).length;

      for (let i = 0; i < sliced.length && currentNum < maxNum; i++) {
        const a = sliced[i];
        if (!usedIds.has(a.id)) {
          next.push({
            ...a,
            fieldIndex: idx,
            refId: buildPairRefId(a, field, idx, currentNum),
          });
          usedIds.add(a.id);
          currentNum++;
        }
      }
    });

    return next;
  }

  return sliced;
}

export function buildSubmitPayload(state: PlaygroundState): Record<string, any> {
  const payload: Record<string, any> = {
    model_name:
      state.schema?.model_name ||
      (state.taskType === 'video' ? 'video-model-demo' : 'image-model-demo'),
  };

  const activeLayoutId = state.uiState.activeLayoutId;
  const findConfig = (compName: string) => {
    return state.schema?.payloads?.find(
      (p: any) => p.component === compName && isComponentVisible(p, activeLayoutId)
    )?.config;
  };

  const prompterConfig = findConfig('prompter');
  if (prompterConfig && state.formData.prompt) {
    const finalPrompt = formatPromptWithMentions(state.formData.prompt, state.assets);

    payload.prompter = {
      prompt: finalPrompt,
    };
    // 只有在 Schema 明确开启了 optimizer 功能时，才将其真实值带入；否则强制为 false
    payload.prompter.optimize_prompt =
      !!prompterConfig.advanced_config?.optimizer?.enable && !!state.formData.optimize_prompt;
  }

  const doublePrompterConfig = findConfig('double_prompter');
  if (doublePrompterConfig && state.formData.subject_prompt) {
    payload.double_prompter = {
      subject_prompt: state.formData.subject_prompt,
    };
    if (state.formData.assist_prompt) {
      payload.double_prompter.assist_prompt = state.formData.assist_prompt;
    }
  }

  const imageResKitConfig = findConfig('image_resolution_kit');
  const irk = state.formData.image_resolution_kit;
  if (imageResKitConfig && irk?.resolution) {
    const out: Record<string, unknown> = { resolution: irk.resolution };
    if (irk.ratio && isAutoRatio(irk.ratio, imageResKitConfig.options, irk.resolution)) {
      out.ratio = irk.ratio;
    } else if (!irk.ratio) {
      // 自定义模式下，确保输出为数字
      if (irk.width != null) out.width = Number(irk.width);
      if (irk.height != null) out.height = Number(irk.height);
    } else {
      out.ratio = irk.ratio;
      // 锁定下用户修改过 W/H 时优先用 irk 中的值，确保为数字
      if (irk.width != null && irk.height != null) {
        out.width = Number(irk.width);
        out.height = Number(irk.height);
      } else {
        const ratioObj = imageResKitConfig.options
          ?.find((o: any) => o.value === irk.resolution)
          ?.ratio_sizes?.find((r: any) => r.value === irk.ratio);
        if (ratioObj?.width != null) {
          out.width = Number(ratioObj.width);
          out.height = Number(ratioObj.height);
        } else {
          if (irk.width != null) out.width = Number(irk.width);
          if (irk.height != null) out.height = Number(irk.height);
        }
      }
    }
    payload.image_resolution_kit = out;
  }

  const videoResKitConfig = findConfig('video_resolution_kit');
  const vrk = state.formData.video_resolution_kit;
  if (videoResKitConfig && vrk?.resolution) {
    payload.video_resolution_kit = {
      resolution: vrk.resolution,
      ratio: vrk.ratio || '1:1',
      ...(vrk.audio_generation === undefined ? {} : { audio_generation: !!vrk.audio_generation }),
    };
  }

  const outputNumConfig = findConfig('output_num');
  if (outputNumConfig && state.formData.num !== undefined) {
    payload.output_num = {
      num: state.formData.num,
    };
  }

  const videoDurationConfig = findConfig('video_duration');
  if (videoDurationConfig && state.formData.video_duration !== undefined) {
    payload.video_duration = {
      duration: state.formData.video_duration.duration,
    };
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
    if (config && state.formData[key] !== undefined) {
      payload[key] = {
        value: state.formData[key]!.value,
      };
    }
  });

  const SWITCH_FIELDS = ['web_search'] as const;
  SWITCH_FIELDS.forEach(key => {
    const config = findConfig(key);
    if (config && state.formData[key] !== undefined) {
      payload[key] = {
        value: !!state.formData[key]!.value,
      };
    }
  });

  const sizeCustomizerConfig = findConfig('size_customizer');
  const sc = state.formData.size_customizer;
  if (sizeCustomizerConfig && sc) {
    payload.size_customizer = {
      width: Number(sc.width),
      height: Number(sc.height),
    };
  }

  const inputMaterialsConfig = findConfig('input_materials');
  if (inputMaterialsConfig && state.formData.input_materials !== undefined) {
    payload.input_materials = state.formData.input_materials;
  }

  // 序列化 additional_settings 的子组件，统一包裹在 additional_settings 下
  const additionalSettingsConfig = findConfig('additional_settings');
  const fd = state.formData as any;
  const additionalSettings: Record<string, any> = {};
  if (
    additionalSettingsConfig &&
    !additionalSettingsConfig.forbidden_display &&
    Array.isArray(additionalSettingsConfig.components)
  ) {
    additionalSettingsConfig.components.forEach((comp: any) => {
      const compConfig = comp.config;
      if (compConfig && !compConfig.forbidden_display && fd[comp.name] !== undefined) {
        if (comp.type === 'enums') {
          additionalSettings[comp.name] = {
            value: fd[comp.name]?.value,
          };
        } else if (comp.type === 'switch') {
          additionalSettings[comp.name] = {
            value: !!fd[comp.name]?.value,
          };
        } else if (comp.type === 'seed') {
          const seedVal = Number(fd[comp.name]?.value);
          additionalSettings[comp.name] = {
            value: isNaN(seedVal) ? -1 : seedVal,
          };
        }
      }
    });
  }
  if (Object.keys(additionalSettings).length > 0) {
    payload.additional_settings = additionalSettings;
  }

  return payload;
}

export function restoreTaskParams(task: any): Partial<PlaygroundState> {
  const paramsStr = task.request_params;
  if (!paramsStr) return {};

  let params: any = {};
  try {
    params = typeof paramsStr === 'string' ? JSON.parse(paramsStr) : paramsStr;
  } catch (e) {
    console.error('Failed to parse request_params', e);
    return {};
  }

  const state: Partial<PlaygroundState> = {
    formData: {},
    assets: [],
  };

  // 1. Model & Type
  state.taskType = task.media_type === 'VIDEO' ? 'video' : 'image';

  // 2. Materials & Assets
  const restoredAssets = params.input_materials
    ? buildAssetsFromInputMaterialPayload(params.input_materials)
    : [];

  if (params.input_materials) {
    state.uiState = {
      ...state.uiState,
      activeLayoutId: params.input_materials.widget_id,
    } as any;
    state.assets = restoredAssets;
    state.formData!.input_materials = params.input_materials;
  }

  // 3. Prompter
  if (params.prompter) {
    state.formData!.prompt = decodePromptMentionsToHtml(
      params.prompter.prompt || '',
      restoredAssets
    );
    state.formData!.optimize_prompt = params.prompter.optimize_prompt;
  }

  // 4. Double Prompter
  if (params.double_prompter) {
    state.formData!.subject_prompt = params.double_prompter.subject_prompt;
    state.formData!.assist_prompt = params.double_prompter.assist_prompt;
  }

  // 5. Resolution Kits
  if (params.image_resolution_kit) {
    state.formData!.image_resolution_kit = {
      resolution: params.image_resolution_kit.resolution,
      ratio: params.image_resolution_kit.ratio,
      width: params.image_resolution_kit.width,
      height: params.image_resolution_kit.height,
    };
  }
  if (params.video_resolution_kit) {
    state.formData!.video_resolution_kit = {
      resolution: params.video_resolution_kit.resolution,
      ratio: params.video_resolution_kit.ratio,
      audio_generation: params.video_resolution_kit.audio_generation,
    };
  }

  // 6. Output Num
  if (params.output_num) {
    state.formData!.num = params.output_num.num;
  }

  // 7. Video Duration
  if (params.video_duration) {
    state.formData!.video_duration = {
      duration: params.video_duration.duration,
    };
  }

  // 8. Enums
  if (params.frames) state.formData!.frames = params.frames;
  if (params.fps) state.formData!.fps = params.fps;
  if (params.aspect_ratio) state.formData!.aspect_ratio = params.aspect_ratio;
  if (params.image_resolution) state.formData!.image_resolution = params.image_resolution;
  if (params.video_resolution) state.formData!.video_resolution = params.video_resolution;
  if (params.web_search) state.formData!.web_search = params.web_search;

  // 9. 还原 additional_settings 中的子组件字段
  if (params.additional_settings && typeof params.additional_settings === 'object') {
    Object.entries(params.additional_settings).forEach(([key, val]) => {
      (state.formData as any)[key] = val;
    });
  }

  // 10. 还原其他自定义扩展组件字段
  const knownFields = [
    'model_name',
    'prompter',
    'double_prompter',
    'image_resolution_kit',
    'video_resolution_kit',
    'output_num',
    'video_duration',
    'input_materials',
    'size_customizer',
    'num',
    'additional_settings',
  ];
  Object.keys(params).forEach(key => {
    if (
      !knownFields.includes(key) &&
      params[key] &&
      typeof params[key] === 'object' &&
      'value' in params[key]
    ) {
      (state.formData as any)[key] = params[key];
    }
  });

  return state;
}
