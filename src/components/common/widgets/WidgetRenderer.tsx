'use client';

import React from 'react';
import { NumberWidget } from './number';
import { TextWidget } from './text';
import { CustomTextWidget } from './textarea';
import { ToggleWidget } from './toggle';
import SelectModelWidget from './select-model';
import Select from './Select-widget';
import { clientFetch } from '@/utils/clientFetch';
import VUploadImageNoWebp from '../ui/vUploadImageNoWebp';
import VUploadAudio from '../upload/vUploadAudio';
// import SelectWidget from './Select';

// 定义 Widget 接口，与 ExportDialog 中的 NodeWidget 保持一致
interface WidgetProps {
  widget: any;
  disabled?: boolean;
  className?: string;
  onChange?: (value: any) => void;
  nodeId?: number | string; // 节点ID，用于更新全局映射表
  mobileMode?: boolean;
}

/**
 * 根据 widget.node_type 判断对应的模型类型
 * @param nodeType widget的node_type
 * @param availableModelTypes 可用的模型类型数组
 * @returns 对应的模型类型数组
 */
const getModelTypesFromNodeType = (nodeType: string, availableModelTypes: string[]): string[] => {
  const nodeTypeLower = nodeType?.toLowerCase();

  // 循环遍历可用的模型类型，查找匹配项
  const matchedTypes: string[] = [];

  for (const modelType of availableModelTypes) {
    const modelTypeLower = modelType?.toLowerCase();

    // 检查node_type是否包含模型类型关键词
    if (nodeTypeLower?.includes(modelTypeLower)) {
      matchedTypes.push(modelType);
    }
  }

  // 如果没有找到匹配项，返回Other
  return matchedTypes.length > 0 ? matchedTypes : ['Other'];
};
/* 仅解析 object 或者 array 类型的字符串 */
const parseFieldValue = (val: any) => {
  if (typeof val === 'string') {
    const t = val.trim();
    if (t.length === 0) return val;
    if (t[0] !== '{' && t[0] !== '[' && t[0] !== '"') {
      return val;
    }
  }
  let result = val;
  try {
    result = JSON.parse(result as string);
    if (typeof result === 'string' && result.startsWith('"') && result.endsWith('"')) {
      result = JSON.parse(result);
    }
  } catch {
    return val;
  }
  return result;
};

/**
 * WidgetRenderer 组件
 * 根据 widget 类型渲染对应的组件
 */

const ComboWidget = ({ widget, disabled, className, onChange, nodeId, mobileMode }: any) => {
  const [modelTypes, setModelTypes] = React.useState<string[]>(['Other']);
  const lastCorrectedValueRef = React.useRef<any>(undefined);

  // 获取可用的模型类型列表
  React.useEffect(() => {
    clientFetch('/special/community/model_types').then((res: any) => {
      const types = res.data.map((e: any) => e.value);
      // 根据 widget.node_type 获取对应的模型类型
      const matchedTypes = getModelTypesFromNodeType(widget.node_type, types);
      setModelTypes(matchedTypes);
    });
  }, [widget.node_type]);
  // 解析双重转义的 value
  const cleanValue = parseFieldValue(widget.value);
  const cleanOptions = parseFieldValue(widget.options);

  // 为了显示，需要转换为字符串
  const displayValue = String(cleanValue);

  // 自动修正值的类型
  React.useEffect(() => {
    if (!onChange || !cleanOptions?.values || !Array.isArray(cleanOptions.values)) {
      return;
    }

    // 找到匹配的选项
    const matchedOption = cleanOptions.values.find(
      (opt: any) => String(opt) === String(cleanValue)
    );

    // 如果找到匹配项，且类型不同，且不是上次修正过的值
    if (
      matchedOption !== undefined &&
      matchedOption !== cleanValue &&
      matchedOption !== lastCorrectedValueRef.current
    ) {
      lastCorrectedValueRef.current = matchedOption;
      onChange(matchedOption);
    }
  }, [cleanValue, cleanOptions, onChange]);

  const handleChange = React.useCallback(
    (newValue: any) => {
      if (!onChange) return;

      // 如果 options.values 存在，根据匹配的选项恢复原始类型
      if (cleanOptions?.values && Array.isArray(cleanOptions.values)) {
        const matchedOption = cleanOptions.values.find(
          (opt: any) => String(opt) === String(newValue)
        );
        // 如果找到匹配的选项，使用原始类型
        onChange(matchedOption !== undefined ? matchedOption : newValue);
      } else {
        onChange(newValue);
      }
    },
    [onChange, cleanOptions]
  );

  // 处理 SelectModelWidget 的 onChange，支持 modelVersionId 和 options 更新
  const handleModelChange = React.useCallback(
    (value: any) => {
      if (!onChange) return;
      // 如果 value 是对象且包含 options，需要同时更新 widget 的 options
      if (value && typeof value === 'object' && 'options' in value) {
        // 传递包含 value 和 options 的对象
        onChange(value);
      } else {
        // 向后兼容：如果只是简单的值，直接传递
        onChange(value);
      }
    },
    [onChange]
  );

  const regex = /^(\w+).*Loader.*/i;
  const isLoaderNode = widget.node_type?.match(regex);
  if (isLoaderNode) {
    let modelVersionIdValue: number | string | undefined = undefined;
    modelVersionIdValue = widget.options.model_version_map[cleanValue] || cleanValue;
    return (
      <SelectModelWidget
        value={modelVersionIdValue}
        options={cleanOptions}
        disabled={disabled}
        className={className}
        modelType={modelTypes} // 模型类型
        onChange={handleModelChange}
        nodeId={nodeId || widget.node_id}
        widgetName={widget.name}
        isLoadField={widget.is_load_field === true}
        mobileMode={mobileMode}
      />
    );
  }
  return (
    <Select
      value={displayValue}
      options={cleanOptions}
      disabled={disabled}
      className={className}
      onChange={handleChange}
      mobileMode={mobileMode}
    />
  );
};
const loadNodeList = ['LoadImage', 'LoadImageMask', 'LoadVideo', 'Load3D', '图像', 'VHS_LoadVideo'];

const audioNodeList = ['LoadAudio'];

const AudioWidget = ({ widget, disabled, onChange }: any) => {
  const nodeType = widget.node_type || widget.displayName;
  if (audioNodeList.includes(nodeType)) {
    const audioValue = parseFieldValue(widget.value);
    return (
      <VUploadAudio
        modelValue={audioValue}
        previewPrc={audioValue}
        onChange={onChange}
        fileTypeSite={'inputs'}
        disabled={disabled}
      />
    );
  }
  return null;
};

const ImageWidget = ({ widget, disabled, onChange, mobileMode }: any) => {
  const nodeType = widget.node_type || widget.displayName;
  if (loadNodeList.includes(nodeType)) {
    const imageValue = parseFieldValue(widget.value);

    // 根据节点类型确定上传类型
    let uploadType: 'image' | 'video' | 'both' = 'both';
    if (nodeType === 'LoadImage' || nodeType === 'LoadImageMask' || nodeType === '图像') {
      uploadType = 'image';
    } else if (nodeType === 'LoadVideo') {
      uploadType = 'video'; // 只支持视频
    }

    return (
      <VUploadImageNoWebp
        modelValue={imageValue}
        uploadType={uploadType}
        previewPrc={imageValue}
        onChange={onChange}
        fileTypeSite={'inputs'}
        disabled={disabled}
        showEditButton={!mobileMode}
      />
    );
  }
  return null;
};
export function WidgetRenderer({
  widget,
  disabled = true,
  className = '',
  onChange,
  nodeId,
  mobileMode = false,
}: WidgetProps) {
  // 统一处理所有类型的 value
  const cleanValue = parseFieldValue(widget.value);
  const cleanOptions = parseFieldValue(widget.options);

  switch (widget.type.toLowerCase()) {
    case 'number':
    case 'slider':
      return (
        <NumberWidget
          value={cleanValue}
          options={cleanOptions}
          disabled={disabled}
          className={className}
          onChange={onChange}
        />
      );
    case 'text':
    case 'string':
      return (
        <TextWidget
          value={cleanValue}
          options={cleanOptions}
          disabled={disabled}
          className={className}
          onChange={onChange}
        />
      );
    case 'customtext':
      return (
        <CustomTextWidget
          value={typeof widget.value === 'string' ? widget.value : JSON.stringify(widget.value)}
          options={cleanOptions}
          disabled={disabled}
          className={className}
          onChange={onChange}
        />
      );
    case 'toggle':
    case 'boolean':
      return (
        <ToggleWidget
          value={cleanValue}
          options={cleanOptions}
          disabled={disabled}
          className={className}
          onChange={onChange}
        />
      );
    case 'combo':
      return (
        <ComboWidget
          widget={{ ...widget, value: cleanValue, options: cleanOptions }}
          disabled={disabled}
          className={className}
          onChange={onChange}
          nodeId={nodeId || widget.node_id}
          mobileMode={mobileMode}
        />
      );
    case 'hidden':
      const nodeType = widget.node_type || widget.displayName;
      if (audioNodeList.includes(nodeType)) {
        return <AudioWidget widget={widget} disabled={disabled} onChange={onChange} />;
      }
      return (
        <ImageWidget
          widget={widget}
          disabled={disabled}
          onChange={onChange}
          mobileMode={mobileMode}
        />
      );

    default:
      return (
        <div
          className={`bg-gray-850 border border-gray-700 rounded px-3 py-1.5 text-gray-300 text-sm h-8 flex items-center ${className}`}
        >
          {cleanValue}
        </div>
      );
  }
}

export default WidgetRenderer;
