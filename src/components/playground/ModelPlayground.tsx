import React, { useEffect } from 'react';
import { usePlaygroundStore } from './store';
import { PlaygroundListItem } from './types';
import {
  PrompterWidget,
  DoublePrompterWidget,
  ResolutionKitWidget,
  EnumWidget,
  OutputNumWidget,
  InputMaterialsWidget,
  VideoDurationWidget,
} from './widgets';
import { cn } from '@/lib/utils';
import { Layers } from 'lucide-react';
import { isComponentVisible } from './utils/materials';

export interface ModelPlaygroundProps {
  initialSchema?: PlaygroundListItem;
  className?: string;
}

export const ModelPlayground: React.FC<ModelPlaygroundProps> = ({ initialSchema, className }) => {
  const {
    schema,
    formData,
    uiState,
    assets,
    setSchema,

    // Actions
    setActiveLayoutId,
    addAsset,
    removeAsset,
    updateAsset,

    setPrompt,
    setOptimizePrompt,
    setDoublePromptSubject,
    setDoublePromptAssist,

    // Enum bindings
    setEnumField,
    setOutputNum,

    // Resolution
    setImageResolutionKit,
    setVideoResolutionKit,
    setCustomImageSize,
    setImageDimensionsWithRatio,

    setVideoDuration,
  } = usePlaygroundStore();

  const activeLayoutId = uiState.activeLayoutId;

  // 组件装载或 initialSchema 变更时，写入核心 Store
  useEffect(() => {
    if (initialSchema) {
      setSchema(initialSchema);
    }
  }, [initialSchema, setSchema]);

  if (!schema) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400">
        <div className="animate-pulse flex flex-col items-center gap-2">
          <Layers className="w-8 h-8 opacity-20" />
          <span className="text-sm">模型引擎加载中...</span>
        </div>
      </div>
    );
  }

  const findConfig = (compName: string) => {
    return schema?.payloads?.find(
      (p: any) => p.component === compName && isComponentVisible(p, activeLayoutId)
    )?.config;
  };

  const inputMaterialsConfig = findConfig('input_materials');
  const prompterConfig = findConfig('prompter');
  const doublePrompterConfig = findConfig('double_prompter');
  const imageResKitConfig = findConfig('image_resolution_kit');
  const videoResKitConfig = findConfig('video_resolution_kit');
  const framesConfig = findConfig('frames');
  const aspectRatioConfig = findConfig('aspect_ratio');
  const fpsConfig = findConfig('fps');
  const videoDurationConfig = findConfig('video_duration');
  const outputNumConfig = findConfig('output_num');
  const imageResolutionConfig = findConfig('image_resolution');
  const videoResolutionConfig = findConfig('video_resolution');

  return (
    <div className={cn('flex flex-col gap-6 w-full max-w-3xl mx-auto pb-24', className)}>
      {/* 1. 物料池区块 (如有) */}
      {inputMaterialsConfig && (
        <div className="space-y-2">
          <InputMaterialsWidget
            options={inputMaterialsConfig.supported_materials}
            activeLayoutId={activeLayoutId}
            onLayoutChange={setActiveLayoutId}
            assets={assets}
            onAddAsset={addAsset}
            onRemoveAsset={removeAsset}
            onUpdateAsset={updateAsset}
          />
        </div>
      )}

      {/* 2. 提示词区块 */}
      {prompterConfig && (
        <PrompterWidget
          schema={prompterConfig}
          value={formData.prompt}
          optimizeEnabled={formData.optimize_prompt}
          onChange={setPrompt}
          onOptimizeChange={setOptimizePrompt}
          disabled={
            inputMaterialsConfig?.supported_materials.find(
              (m: any) => m.widget_id === activeLayoutId
            )?.disable_prompt
          }
        />
      )}

      {doublePrompterConfig && (
        <DoublePrompterWidget
          schema={doublePrompterConfig}
          subjectValue={formData.subject_prompt}
          assistValue={formData.assist_prompt}
          onSubjectChange={setDoublePromptSubject}
          onAssistChange={setDoublePromptAssist}
        />
      )}

      {/* 分割线 */}
      {(imageResKitConfig ||
        videoResKitConfig ||
        framesConfig ||
        aspectRatioConfig ||
        fpsConfig ||
        videoDurationConfig ||
        outputNumConfig) && <hr className="border-slate-200 dark:border-slate-800 my-2" />}

      {/* 3. 画面与分辨率套件块 */}
      {imageResKitConfig && (
        <ResolutionKitWidget
          widgetId="image_resolution_kit"
          schema={imageResKitConfig}
          resolution={formData.image_resolution_kit?.resolution}
          ratio={formData.image_resolution_kit?.ratio}
          width={formData.image_resolution_kit?.width}
          height={formData.image_resolution_kit?.height}
          onChangeOption={(res, rat) => setImageResolutionKit(res, rat, imageResKitConfig.options)}
          onCustomSizeChange={setCustomImageSize}
          onLockedDimensionChange={(w, h) =>
            setImageDimensionsWithRatio(
              formData.image_resolution_kit?.resolution ?? '',
              formData.image_resolution_kit?.ratio ?? '1:1',
              w,
              h
            )
          }
        />
      )}

      {videoResKitConfig && (
        <ResolutionKitWidget
          widgetId="video_resolution_kit"
          schema={videoResKitConfig}
          resolution={formData.video_resolution_kit?.resolution}
          ratio={formData.video_resolution_kit?.ratio}
          onChangeOption={(res, rat) => setVideoResolutionKit(res, rat ?? '1:1')}
        />
      )}

      {/* 4. 模型通用枚举与高阶参数区 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
        {aspectRatioConfig && (
          <EnumWidget
            widgetId="aspect_ratio"
            title="画面比例"
            schema={aspectRatioConfig}
            value={formData.aspect_ratio?.value}
            onChange={v => setEnumField('aspect_ratio', v)}
          />
        )}

        {imageResolutionConfig && (
          <EnumWidget
            widgetId="image_resolution"
            title="图像分辨率"
            schema={imageResolutionConfig}
            value={formData.image_resolution?.value}
            onChange={v => setEnumField('image_resolution', v)}
          />
        )}

        {videoResolutionConfig && (
          <EnumWidget
            widgetId="video_resolution"
            title="视频清晰度"
            schema={videoResolutionConfig}
            value={formData.video_resolution?.value}
            onChange={v => setEnumField('video_resolution', v)}
          />
        )}

        {framesConfig && (
          <EnumWidget
            widgetId="frames"
            title="视频帧数"
            schema={framesConfig}
            value={formData.frames?.value}
            onChange={v => setEnumField('frames', v)}
          />
        )}

        {fpsConfig && (
          <EnumWidget
            widgetId="fps"
            title="视频帧率"
            schema={fpsConfig}
            value={formData.fps?.value}
            onChange={v => setEnumField('fps', v)}
          />
        )}
      </div>

      {videoDurationConfig && (
        <VideoDurationWidget
          schema={videoDurationConfig}
          value={formData.video_duration?.duration}
          onChange={setVideoDuration}
        />
      )}

      {/* 5. 底部数量与操作区 */}
      {outputNumConfig && (
        <div className="pt-2">
          <OutputNumWidget schema={outputNumConfig} value={formData.num} onChange={setOutputNum} />
        </div>
      )}
    </div>
  );
};
