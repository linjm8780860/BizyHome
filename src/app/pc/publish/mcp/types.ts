export interface InputNode {
  id: number;
  node_id: number;
  node_name: string;
  node_type: string;
  field_name: string;
  field_type: string;
  field_options: string;
  field_label: string;
  field_value: string;
  field_tooltip?: string;
  variable_name: string;
  is_load_field?: boolean;
  sort?: number;
}

export interface ToolProperty {
  id: number;
  input_node_id: number;
  variable_desc: string;
  required: boolean;
  variable_type: string;
  variable_name: string;
  field_label: string;
}

export interface McpFormData {
  name: string;
  config_name: string;
  description: string;
  intro: string;
  icon: string;
  public: boolean;
  tool: {
    name: string;
    intro: string;
    properties: ToolProperty[];
  };
}

export interface McpSubmitData {
  bizy_model_id: number;
  bizy_model_version_id: number;
  name: string;
  config_name: string;
  description: string;
  intro: string;
  icon: string;
  tool: {
    name: string;
    intro: string;
    properties: {
      id: number;
      input_node_id: number;
      variable_desc: string;
      required: boolean;
    }[];
  };
}
