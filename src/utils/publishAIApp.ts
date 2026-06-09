import { clientFetch } from './clientFetch';

interface NodeWidget {
  name: string;
  displayName?: string;
  value: any;
  type: string;
  options?: {
    values?: string[];
    [key: string]: any;
  };
  tooltip?: string;
  label?: string;
  placeholder?: string;
  field_options?: any;
  checksum?: string;
  sign?: string;
  [key: string]: any;
}

interface Node {
  id: number;
  title: string;
  type: string;
  comfyClass: string;
  widgets: NodeWidget[];
  _hideWidgets?: boolean;
}

interface ParamOrder {
  nodeId: number;
  widgetIndex: number;
  order: number;
}

interface PublishParams {
  id?: number; // 添加可选的id参数，用于编辑模式
  version_id?: number; // 添加可选的version_id参数，用于更新应用
  name: string;
  base_model: string;
  intro: string;
  public: boolean;
  cover_urls: string[];
  draft_id: number;
  workflow_id: number;
  content_key: string;
  checksum: string;
  md5_hash?: string;
  web_app_prompt_content: any;
  nodes: Node[];
  paramOrder: ParamOrder[];
  process_transforms?: any[];
  path?: string;
  sign?: string;
  bizy_model_id?: string; // bizy_model_id参数，用于编辑模式
  auto_create_workflow?: boolean;
}

/**
 * 格式化节点参数
 * 将节点和参数顺序转换为API所需的input_nodes格式
 */
function formatNodeParams(nodes: Node[], paramOrder: ParamOrder[]) {
  console.log('格式化节点参数:', nodes, paramOrder);

  // 创建排序后的参数列表
  const sortedParams = paramOrder
    .sort((a, b) => a.order - b.order)
    .map(param => {
      // 找到对应的节点
      const node = nodes.find(n => n.id === param.nodeId);
      if (!node) return null;

      // 找到对应的widget
      const widget = node.widgets[param.widgetIndex];
      if (!widget) return null;

      // 处理widget的值
      let field_value = widget.value;

      // 如果值存在，根据类型进行适当处理
      if (widget.value === undefined || widget.value === null) {
        field_value = '';
      }
      // 处理options为字符串格式
      let field_options: any = '{}';
      if (widget.options && Object.keys(widget.options).length > 0) {
        try {
          if (typeof widget.options === 'string') {
            field_options = widget.options;
          } else {
            field_options = JSON.stringify(widget.options);
          }
        } catch (e) {
          console.warn('无法序列化options:', e);
          field_options = '{}';
        }
      }

      // 构建参数对象，符合API要求格式
      const result = {
        id: widget.id || 0, // 使用保存的id，如果没有则默认为0
        node_id: node.id,
        node_name: node.title, // 改为node_name
        node_type: node.comfyClass || node.type,
        field_name: widget.name, // 改为field_name
        field_type: widget.type, // 改为field_type
        field_options: field_options, // 序列化后的options
        field_label: widget.displayName || widget.label || widget.name, // 添加field_label
        field_tooltip: widget.tooltip || '',
        field_value: field_value, // 处理后的值
        sort: param.order, // 使用参数的排序值
        is_load_field: widget.is_load_field || false, // 默认为false
      };

      return result;
    })
    .filter(Boolean);

  console.log('排序后的参数列表:', sortedParams);
  return sortedParams;
}

/**
 * 发布或更新AI应用
 * @param params 发布参数
 * @returns
 */
export async function publishAIApp(params: PublishParams) {
  try {
    console.log(params.id ? '更新AI应用参数:' : '发布AI应用参数:', params);

    // 准备input_nodes参数
    const input_nodes = formatNodeParams(params.nodes, params.paramOrder);

    // 确定是否为编辑模式
    const isEditMode = !!params.id;

    // 构建请求体
    const requestBody: any = {
      name: params.name,
      type: 'Application', // 写死为 Application
      base_model: params.base_model,
      intro: params.intro,
      public: params.public,
      cover_urls: params.cover_urls,
      draft_id: params.draft_id,
      // workflow_id只在非编辑模式下添加
      ...(isEditMode ? {} : { workflow_id: params.workflow_id }),
      tags: [], // 添加默认的空标签数组
      // web_app_prompt_content 应该是字符串格式的 JSON
      web_app_prompt_content:
        typeof params.web_app_prompt_content === 'string'
          ? params.web_app_prompt_content
          : JSON.stringify(params.web_app_prompt_content),
      input_nodes,
      process_transforms: params.process_transforms || [],
      ...(params.md5_hash ? { md5_hash: params.md5_hash } : {}),
      auto_create_workflow: params.auto_create_workflow,
    };

    // 只有在创建应用时才添加path和sign参数
    // if (!isEditMode) {
    // 创建应用时: content_key -> path, checksum -> sign
    if (params.content_key) {
      requestBody.path = params.content_key;
      console.log('设置path参数:', params.content_key);
    }

    if (params.checksum) {
      requestBody.sign = params.checksum;
      console.log('设置sign参数:', params.checksum);
    }
    // } else {
    //   // 编辑模式不需要在请求体中设置path和sign
    //   console.log('编辑模式，不设置path和sign参数');
    // }

    // 如果是更新操作，添加version_id字段
    if (params.id && params.version_id) {
      // 确保version_id被添加到请求体中
      requestBody.version_id = params.version_id;
      console.log('添加version_id到请求体:', params.version_id);

      // 打印参数，方便调试
      console.log('params----', params);
      console.log('requestBody----', requestBody);
    }

    // 确定请求URL和方法
    // 编辑模式时，优先使用bizy_model_id作为URL路径参数
    const url = isEditMode ? `/x/v1/webapp/${params.bizy_model_id || params.id}` : '/x/v1/webapp';
    const method = isEditMode ? 'PUT' : 'POST';

    console.log(`发送${isEditMode ? '更新' : '发布'}请求:`, {
      url,
      method,
      body: requestBody,
    });

    // 发送请求
    const response = await clientFetch(url, {
      method,
      body: requestBody,
    });

    console.log(`${isEditMode ? '更新' : '发布'}响应:`, response);
    return response;
  } catch (error) {
    console.error(params.id ? '更新AI应用失败:' : '发布AI应用失败:', error);
    throw error;
  }
}
