'use client';
import { useEffect, useState } from 'react';
import { Highlight, themes, Prism } from 'prism-react-renderer';
import { Button } from '@/components/ui/button';
import { Copy, Check, MousePointerClick, HelpCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQueueStore } from '@/store/queueStore';
import VTooltip from '@/components/pc/models/vTooltip';
import { parseModelOptions, findDisplayNameByVersionId } from '@/utils/modelOptions';

interface CodeDisplayProps {
  web_app_id: number;
  inputValues: any[];
  className?: string;
}

const getSuppressPreviewOutput = () => {
  if (typeof window === 'undefined') {
    return true;
  }

  return window.localStorage.getItem('suppress_preview_output') !== 'false';
};

export default function CodeDisplay({ web_app_id, inputValues, className }: CodeDisplayProps) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [suppressPreviewOutput, setSuppressPreviewOutput] = useState(true);
  const { getBackendId } = useQueueStore();
  const [selectedLanguage, setSelectedLanguage] = useState<'javascript' | 'python' | 'shell'>(
    'javascript'
  );

  const HIGHLIGHT_TARGET = 'YOUR_API_KEY';

  const handleCopy = async () => {
    try {
      const currentCode = generateApiCodeExamples(getSuppressPreviewOutput())[selectedLanguage]
        .code;
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  // 根据输入值生成请求体
  const generateRequestBody = (inputValues: any[]) => {
    const body: any = {};
    const loadFieldInfoMap = new Map<
      string,
      {
        originalValue: string;
        modelVersionId: number | string | null;
        modelVersionMap: Record<string, string | number>;
        displayNameMap: Record<string, string>;
      }
    >();

    inputValues.forEach((item: any) => {
      let fieldValue = item.field_value;

      if (item.is_load_field === true && fieldValue !== undefined && fieldValue !== null) {
        const parsedOptions = parseModelOptions(item.field_options);
        if (!parsedOptions) {
          body[item.variable_name] = fieldValue;
          return;
        }

        let displayName: string | undefined = undefined;
        let modelVersionId: number | string | undefined = undefined;

        // 如果 field_value 是对象且包含 modelVersionId，通过 modelVersionId 获取 displayName
        if (typeof fieldValue === 'object' && fieldValue?.modelVersionId) {
          modelVersionId =
            typeof fieldValue.modelVersionId === 'number'
              ? fieldValue.modelVersionId
              : typeof fieldValue.modelVersionId === 'string'
                ? Number(fieldValue.modelVersionId)
                : undefined;

          if (
            modelVersionId !== undefined &&
            modelVersionId !== null &&
            !isNaN(Number(modelVersionId))
          ) {
            // 使用工具函数查找 displayName
            displayName = findDisplayNameByVersionId(parsedOptions, Number(modelVersionId));
          }
        } else {
          // field_value 是 displayName（字符串），通过 displayName 获取 modelVersionId
          displayName = typeof fieldValue === 'string' ? fieldValue : String(fieldValue);
          modelVersionId = parsedOptions.model_version_map[displayName];
        }

        if (displayName !== undefined && modelVersionId !== undefined && modelVersionId !== null) {
          loadFieldInfoMap.set(item.variable_name, {
            originalValue: displayName,
            modelVersionId: modelVersionId,
            modelVersionMap: parsedOptions.model_version_map,
            displayNameMap: parsedOptions.display_name_map,
          });
          // body 中使用 displayName（字符串）
          fieldValue = displayName;
        }
      }

      // 如果是图片 URL，去除 ? 后的查询参数
      if (
        typeof fieldValue === 'string' &&
        /^https?:\/\/.+\.(png|jpg|jpeg|webp|gif|bmp|svg|tiff)(\?.*)?$/i.test(fieldValue)
      ) {
        const urlWithoutQuery = fieldValue.split('?')[0];
        fieldValue = urlWithoutQuery;
      }

      body[item.variable_name] = fieldValue;
    });

    return { body, loadFieldInfoMap };
  };

  // 根据语言获取注释符号
  const getCommentSymbol = (language: 'javascript' | 'python' | 'shell'): string => {
    return language === 'javascript' ? '//' : '#';
  };

  // 为指定语言添加注释到 bodyString
  const addCommentsToBodyString = (
    bodyString: string,
    loadFieldInfoMap: Map<
      string,
      {
        originalValue: string;
        modelVersionId: number | string | null;
        modelVersionMap: Record<string, string | number>;
        displayNameMap: Record<string, string>;
      }
    >,
    language: 'javascript' | 'python' | 'shell'
  ): string => {
    let result = bodyString;
    const commentSymbol = getCommentSymbol(language);

    if (loadFieldInfoMap.size > 0) {
      loadFieldInfoMap.forEach(
        (
          info: {
            originalValue: string;
            modelVersionId: number | string | null;
            modelVersionMap: Record<string, string | number>;
            displayNameMap: Record<string, string>;
          },
          fieldName: string
        ) => {
          const escapedFieldName = fieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          // body 中使用的是 displayName（字符串），所以匹配 displayName
          const valuePattern = `"${info.originalValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`;
          const fieldPattern = new RegExp(
            `(\\s*"${escapedFieldName}"\\s*:\\s*(${valuePattern}))(,?)`,
            'g'
          );
          result = result.replace(fieldPattern, (match, fieldPart, valuePart, comma) => {
            // 新格式：display_name_map: { "displayName": "modelName" }
            // 注释直接使用 display_name_map 的 key（displayName）
            const allMappings = Object.keys(info.displayNameMap).join(', ');
            // 只有在有映射数据时才添加注释
            if (allMappings) {
              const comment = ` ${commentSymbol} ${allMappings}`;
              if (comma) {
                return `${fieldPart}${comma}${comment}`;
              } else {
                return `${fieldPart},${comment}`;
              }
            }
            return match;
          });
        }
      );
    }

    return result;
  };

  const generateApiCodeExamples = (suppressPreviewOutputValue = suppressPreviewOutput) => {
    const { body: requestBody, loadFieldInfoMap } = generateRequestBody(inputValues);
    const backendId = getBackendId('WEBAPP');

    const requestBodyObj: any = {
      web_app_id,
      suppress_preview_output: suppressPreviewOutputValue,
      input_values: requestBody,
    };
    if (backendId !== 0) {
      requestBodyObj.backend_id = backendId;
    }

    const baseBodyString = JSON.stringify(requestBodyObj, null, 2);
    const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/w/v1/webapp/task/openapi/create`;

    // 为每种语言生成带注释的 bodyString
    const javascriptBodyString = addCommentsToBodyString(
      baseBodyString,
      loadFieldInfoMap,
      'javascript'
    );
    const pythonBodyString = addCommentsToBodyString(baseBodyString, loadFieldInfoMap, 'python');
    const shellBodyString = addCommentsToBodyString(baseBodyString, loadFieldInfoMap, 'shell');

    return {
      javascript: {
        language: 'javascript',
        code: `// JavaScript 示例代码
const response = await fetch('${apiUrl}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_API_KEY'
  },
  body: JSON.stringify(${javascriptBodyString
    .split('\n')
    .map((line, index) => (index === 0 ? line : '    ' + line))
    .join('\n')})
});

const result = await response.json();
console.log('生成结果:', result);`,
      },
      python: {
        language: 'python',
        code: `# Python 示例代码
import requests
import json

url = "${apiUrl}"
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer YOUR_API_KEY"
}
data = ${pythonBodyString
          .replace(
            /"suppress_preview_output": (true|false)/g,
            boolValue => `"suppress_preview_output": ${boolValue === 'true' ? 'True' : 'False'}`
          )
          .split('\n')
          .map((line, index) => (index === 0 ? line : '    ' + line))
          .join('\n')}

response = requests.post(url, headers=headers, json=data)
result = response.json()
print("生成结果:", result)`,
      },
      shell: {
        language: 'shell',
        code: `# Shell 示例代码
curl -X POST "${apiUrl}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -d '${shellBodyString.replace(/'/g, "'\\''")}'`,
      },
    };
  };

  const codeExamples = generateApiCodeExamples();
  const currentCode = codeExamples[selectedLanguage];
  const [bashReady, setBashReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSuppressPreviewOutput(getSuppressPreviewOutput());
  }, [open]);

  useEffect((): void => {
    // 加载 bash 语法支持（prism-react-renderer 默认未内置）
    try {
      // 让 prism-react-renderer 的 Prism 暴露到全局，供 prismjs 扩展语言挂载
      (typeof global !== 'undefined' ? (global as any) : (window as any)).Prism = Prism as any;
      // 动态引入，无类型声明，采用 ts-expect-error 抑制
      // @ts-expect-error prismjs 组件缺少类型声明，运行时动态注册 bash 语法
      import('prismjs/components/prism-bash')
        .then(() => setBashReady(true))
        .catch(() => setBashReady(false));
    } catch {
      setBashReady(false);
    }
  }, []);

  const resolvedLanguage =
    selectedLanguage === 'shell' ? (bashReady ? 'bash' : 'markup') : selectedLanguage;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={className}>
          <MousePointerClick className="w-3 h-3 mr-1" />
          API
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden bg-black">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-4">
            <div className="flex items-center gap-2">
              <span>API 示例代码</span>
              <Select
                value={selectedLanguage}
                onValueChange={(value: 'javascript' | 'python' | 'shell') =>
                  setSelectedLanguage(value)
                }
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="javascript">JavaScript</SelectItem>
                  <SelectItem value="python">Python</SelectItem>
                  <SelectItem value="shell">Shell</SelectItem>
                </SelectContent>
              </Select>
              <VTooltip content="更多用法">
                <button
                  onClick={() =>
                    window.open('https://docs.bizyair.cn/api/api-reference.html', '_blank')
                  }
                  className="p-1 rounded-full hover:bg-slate-700 transition-colors"
                  aria-label="更多用法"
                >
                  <HelpCircle className="w-4 h-4 text-slate-400 hover:text-white" />
                </button>
              </VTooltip>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-8 px-3 text-sm hover:bg-slate-700"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-2" />
                  复制代码
                </>
              )}
            </Button>
          </DialogTitle>
        </DialogHeader>
        <div className="overflow-y-auto overflow-x-hidden max-h-[60vh] scrollbar-custom">
          <Highlight
            key={`hl-${resolvedLanguage}-${bashReady ? '1' : '0'}`}
            theme={themes.vsDark}
            code={currentCode.code}
            language={resolvedLanguage as any}
          >
            {({ className, style, tokens, getLineProps, getTokenProps }: any) => (
              <pre
                className={className}
                style={{
                  ...style,
                  margin: 0,
                  padding: '1rem',
                  fontSize: '0.875rem',
                  lineHeight: '1.5',
                  backgroundColor: '#1e293b',
                  borderRadius: '0.5rem',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'keep-all',
                  overflow: 'visible',
                }}
              >
                {tokens.map((line: any[], i: number) => {
                  const lineProps = getLineProps({ line });
                  return (
                    <div key={i} {...lineProps}>
                      {line.map((token: any, key: number) => {
                        const tokenProps: any = getTokenProps({ token });
                        const content = String(tokenProps.children ?? '');
                        if (!content.includes(HIGHLIGHT_TARGET)) {
                          return <span key={key} {...tokenProps} />;
                        }
                        const parts = content.split(HIGHLIGHT_TARGET);
                        return (
                          <span key={key} className={tokenProps.className} style={tokenProps.style}>
                            {parts.map((part, idx) => (
                              <span key={idx}>
                                {part && (
                                  <span className={tokenProps.className} style={tokenProps.style}>
                                    {part}
                                  </span>
                                )}
                                {idx < parts.length - 1 && (
                                  <mark
                                    data-api-key-highlight="true"
                                    style={{
                                      backgroundColor: '#f59e0b33',
                                      border: '1px solid #f59e0b66',
                                      borderRadius: '4px',
                                      padding: '0 2px',
                                      color: '#fff',
                                      display: 'inline',
                                    }}
                                  >
                                    {HIGHLIGHT_TARGET}
                                  </mark>
                                )}
                              </span>
                            ))}
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </pre>
            )}
          </Highlight>
        </div>
      </DialogContent>
    </Dialog>
  );
}
