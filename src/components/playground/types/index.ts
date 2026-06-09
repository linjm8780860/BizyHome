import {
  PrompterSchema,
  PrompterPayload,
  DoublePrompterSchema,
  DoublePrompterPayload,
} from './prompter';
import {
  ImageResolutionKitSchema,
  ImageResolutionKitPayload,
  VideoResolutionKitSchema,
  VideoResolutionKitPayload,
} from './resolution';
import {
  OutputNumSchema,
  OutputNumPayload,
  EnumSchema,
  EnumPayload,
  SwitchSchema,
  SwitchPayload,
  VideoDurationSchema,
  VideoDurationPayload,
  SizeCustomizerSchema,
  SizeCustomizerPayload,
} from './common';
import {
  InputMaterialsSchema,
  InputMaterialPayloadItem,
  // UploadedAsset,
  // InputMaterialsOption,
  // InputField,
} from './materials';

export * from './prompter';
export * from './resolution';
export * from './common';
export * from './materials';
export * from './api';

/**
 * 整体全局 schema，规定 playground UI 的结构
 */
export interface PlaygroundSchema {
  prompter?: PrompterSchema;
  double_prompter?: DoublePrompterSchema;
  image_resolution_kit?: ImageResolutionKitSchema;
  video_resolution_kit?: VideoResolutionKitSchema;
  output_num?: OutputNumSchema;

  // 通用枚举下拉（视模型而定）
  frames?: EnumSchema<number | string>;
  fps?: EnumSchema<number | string>;
  aspect_ratio?: EnumSchema<number | string>;
  image_resolution?: EnumSchema<number | string>;
  video_resolution?: EnumSchema<number | string>;
  video_duration?: VideoDurationSchema;
  web_search?: SwitchSchema;
  size_customizer?: SizeCustomizerSchema;

  input_materials?: InputMaterialsSchema;
}

/**
 * 通常发送到服务端用于创建任务的扁平化载荷结构，
 * 通过读取对应 schema 字段的当前 UI 状态组装而成。
 */
export interface PlaygroundPayload
  extends Partial<PrompterPayload>,
    Partial<DoublePrompterPayload>,
    Partial<OutputNumPayload> {
  [key: string]: any;
  // image 与 video 分辨率数据分离存储，切换时互不覆盖
  image_resolution_kit?: ImageResolutionKitPayload;
  video_resolution_kit?: VideoResolutionKitPayload;

  frames?: EnumPayload<number | string>;
  fps?: EnumPayload<number | string>;
  aspect_ratio?: EnumPayload<number | string>;
  image_resolution?: EnumPayload<number | string>;
  video_resolution?: EnumPayload<number | string>;
  video_duration?: VideoDurationPayload;
  web_search?: SwitchPayload;
  size_customizer?: SizeCustomizerPayload;

  input_materials?: InputMaterialPayloadItem;
}

export interface PlaygroundListItem
  extends Omit<
    PlaygroundSchema,
    | 'prompter'
    | 'double_prompter'
    | 'image_resolution_kit'
    | 'video_resolution_kit'
    | 'output_num'
    | 'frames'
    | 'fps'
    | 'aspect_ratio'
    | 'image_resolution'
    | 'video_resolution'
    | 'video_duration'
    | 'web_search'
    | 'input_materials'
  > {
  id: number;
  model_name: string;
  name?: string;
  display_name?: string;
  description?: string;
  icon_url?: string;
  tags?: string[];
  labels?: string;
  banner?: string;
  status?: string;
  media_type?: string;
  new_tag?: boolean;
  gray?: boolean;
  sort?: number;
  payloads?: PlaygroundComponentPayload[];
  is_locked?: boolean;
}

export interface PlaygroundComponentPayload {
  id: number;
  component: string;
  config: any;
}
