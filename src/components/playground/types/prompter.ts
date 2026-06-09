export interface TranslatorOption {
  label: string;
  value: string;
}

export interface AdvancedConfig {
  reference_selector?: {
    enable: boolean;
  };
  optimizer?: {
    enable: boolean;
  };
  translator?: {
    enable: boolean;
    options?: TranslatorOption[];
  };
}

export interface PrompterSchema {
  max_length: number;
  placeholder?: string;
  required: boolean;
  advanced_config?: AdvancedConfig;
}

export interface PrompterPayload {
  prompt: string;
  optimize_prompt?: boolean; //当 advanced_config.optimizer.enable 为 true 且 optimized 时，此参数为必需。
}

export interface DoublePrompterSubject {
  label: string;
  max_length: number;
  placeholder?: string;
  required: boolean;
}

export interface DoublePrompterAssist {
  label: string;
  max_length: number;
  placeholder?: string;
  required: boolean;
}

export interface DoublePrompterSchema {
  subject: DoublePrompterSubject;
  assist?: DoublePrompterAssist; // 文档中写为“assist”
}

export interface DoublePrompterPayload {
  subject_prompt: string;
  assist_prompt?: string; // assist被填写时传递
}
