import { McpFormData } from './types';

export const validateConfigName = (value: string): boolean => {
  const pattern = /^[a-zA-Z0-9_-]+$/;
  return pattern.test(value);
};

export const validateToolName = (value: string): boolean => {
  const pattern = /^[a-z_]+$/;
  return pattern.test(value);
};

export const validateForm = (formData: McpFormData): string[] => {
  const errors: string[] = [];

  if (!formData.name.trim()) {
    errors.push('MCP名称不能为空');
  } else if (formData.name.length > 50) {
    errors.push('MCP名称不能超过50个字符');
  }

  if (!formData.config_name.trim()) {
    errors.push('MCP Server名称不能为空');
  } else if (!validateConfigName(formData.config_name)) {
    errors.push('MCP Server名称只能包含字母、数字、下划线和连字符');
  }

  if (!formData.description.trim()) {
    errors.push('概要不能为空');
  } else if (formData.description.length > 5000) {
    errors.push('概要不能超过5000个字符');
  }

  if (!formData.intro.trim()) {
    errors.push('简要描述不能为空');
  } else if (formData.intro.length > 100) {
    errors.push('简要描述不能超过100个字符');
  }

  if (!formData.tool.name.trim()) {
    errors.push('方法名称不能为空');
  } else if (!validateToolName(formData.tool.name)) {
    errors.push('方法名称只能包含小写字母和下划线');
  } else if (formData.tool.name.length > 100) {
    errors.push('方法名称不能超过100个字符');
  }

  if (!formData.tool.intro.trim()) {
    errors.push('方法描述不能为空');
  } else if (formData.tool.intro.length > 300) {
    errors.push('方法描述不能超过300个字符');
  }

  // 验证properties
  formData.tool.properties.forEach(prop => {
    if (!prop.variable_desc.trim()) {
      errors.push(`参数"${prop.field_label}"的描述不能为空`);
    }
  });

  return errors;
};

export const getVariableType = (fieldType: string): string => {
  switch (fieldType) {
    case 'number':
      return 'number';
    case 'checkbox':
      return 'boolean';
    default:
      return 'string';
  }
};

export const generateComboDescription = (
  fieldLabel: string,
  fieldOptions: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  isLoaderField: boolean
): string => {
  try {
    const options = JSON.parse(fieldOptions);
    if (options.values && Array.isArray(options.values)) {
      const valuesList = options.values.join('、');
      return `${fieldLabel}参数，必须从以下选项中取值：${valuesList}`;
    }
    return '';
  } catch (error) {
    console.error('解析field_options失败:', error);
    return '';
  }
};

// 处理icon图片URL，统一添加或修改图片处理参数
// 判断是否为视频文件
const isVideoFile = (url: string): boolean => {
  const videoExtensions = ['mp4', 'mov', 'avi', 'mkv', 'webm', 'flv', 'wmv', 'm4v'];
  const urlWithoutParams = url.split('?')[0].toLowerCase();
  return videoExtensions.some(ext => urlWithoutParams.endsWith(`.${ext}`));
};

export const processIconUrl = (url: string): string => {
  if (!url || url === 'bizyair') {
    return url;
  }

  const [baseUrl, existingParams] = url.split('?');
  const isVideo = isVideoFile(baseUrl);
  // 视频处理参数
  const videoParams = 'x-oss-process=video/snapshot,t_000,w_40,f_jpg';
  // 图片处理参数
  const imageParams =
    'image_process=format,webp&x-oss-process=image/resize,w_40,m_lfit/format,webp';
  if (isVideo) {
    // 视频文件处理
    if (existingParams && existingParams.includes('x-oss-process=video')) {
      const newParams = existingParams.replace(/w_\d+/g, 'w_40');
      return `${baseUrl}?${newParams}`;
    }
    return `${baseUrl}?${videoParams}`;
  } else {
    if (
      existingParams &&
      (existingParams.includes('image_process=') || existingParams.includes('x-oss-process=image'))
    ) {
      // 已有图片处理参数，替换宽度值
      const newParams = existingParams.replace(/w_\d+/g, 'w_40');
      return `${baseUrl}?${newParams}`;
    }
    //兜底
    return `${baseUrl}?${imageParams}`;
  }
};
