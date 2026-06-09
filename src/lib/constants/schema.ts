export const DEFAULT_SCHEMA = {
  type: 'object',
  required: ['name', 'description', 'modelType', 'modelCategory', 'modelFormat', 'modelSize'],
  properties: {
    name: {
      type: 'string',
      title: '模型名称',
      minLength: 1,
      maxLength: 50,
    },
    description: {
      type: 'string',
      title: '模型描述',
      minLength: 1,
      maxLength: 500,
    },
    modelType: {
      type: 'string',
      title: '模型类型',
      enum: [],
    },
    baseModel: {
      type: 'string',
      title: '基础模型',
      enum: [],
    },
    languages: {
      type: 'array',
      title: '支持的语言',
      items: {
        type: 'string',
      },
    },
    tags: {
      type: 'array',
      title: '标签',
      items: {
        type: 'string',
      },
    },
    price: {
      type: 'number',
      title: '价格',
      minimum: 0,
      maximum: 999999,
    },
    versions: {
      type: 'array',
      title: '版本',
      items: {
        type: 'object',
        required: ['version', 'description'],
        properties: {
          version: {
            type: 'string',
            title: '版本号',
          },
          description: {
            type: 'string',
            title: '版本描述',
          },
          releaseDate: {
            type: 'string',
            title: '发布日期',
            format: 'date',
          },
          isLatest: {
            type: 'boolean',
            title: '是否最新版本',
          },
        },
      },
    },
  },
} as const;

export const DEFAULT_UI_SCHEMA = {
  name: {
    'ui:widget': 'text',
    'ui:placeholder': '请输入模型名称',
    'ui:description': '模型名称将显示在模型列表中',
  },
  description: {
    'ui:widget': 'textarea',
    'ui:placeholder': '请输入模型描述',
    'ui:description': '详细描述您的模型功能和特点',
  },
  modelType: {
    'ui:widget': 'select',
    'ui:placeholder': '请选择模型类型',
    'ui:description': '选择您的模型类型',
  },
  baseModel: {
    'ui:widget': 'select',
    'ui:placeholder': '请选择基础模型',
    'ui:description': '选择基础模型',
  },
  languages: {
    'ui:widget': 'multiSelect',
    'ui:placeholder': '请选择支持的语言',
    'ui:description': '选择模型支持的语言',
  },
  tags: {
    'ui:widget': 'multiSelect',
    'ui:placeholder': '请选择标签',
    'ui:description': '选择模型相关的标签',
  },
  price: {
    'ui:widget': 'number',
    'ui:placeholder': '请输入价格',
    'ui:description': '设置模型价格',
  },
  versions: {
    'ui:widget': 'array',
    'ui:description': '添加模型版本信息',
    'ui:options': {
      addable: true,
      removable: true,
      orderable: true,
    },
    items: {
      version: {
        'ui:widget': 'text',
        'ui:placeholder': '请输入版本号（如：1.0.0）',
        title: '版本号',
      },
      description: {
        'ui:widget': 'textarea',
        'ui:placeholder': '请输入版本描述',
        title: '版本描述',
      },
      releaseDate: {
        'ui:widget': 'date',
        'ui:placeholder': '请选择发布日期',
        title: '发布日期',
      },
      isLatest: {
        'ui:widget': 'checkbox',
        'ui:description': '标记为最新版本',
        title: '是否最新版本',
      },
    },
  },
};
