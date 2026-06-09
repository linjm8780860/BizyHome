'use client';

// import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { McpDetailData } from '@/types/mcp';
import { Highlight, themes } from 'prism-react-renderer';
import McpQueueSelector from './McpQueueSelector';
import { useQueueStore } from '@/store/queueStore';

interface McpCodeExampleProps {
  data: McpDetailData;
}

export default function McpCodeExample({ data }: McpCodeExampleProps) {
  const { toast } = useToast();
  const HIGHLIGHT_TARGET = 'YOUR-API-KEY';
  const type = 'MCP_OPENAPI';

  // 获取当前选择的队列（订阅整个 selections 对象）
  const selections = useQueueStore(state => state.selections);
  const selection = selections[type] || { queueType: 'share' as const, autoMode: true };

  // 判断是否使用了专属队列
  const isUsingOnDemandQueue = selection.queueType === 'on_demand';

  const generateConfigExample = () => {
    // 基础 headers
    const headers: any = {
      Authorization: 'Bearer YOUR-API-KEY',
    };
    // 如果选择了专属队列，添加 X-Bizyair-Backend-Id
    if (selection.queueType === 'on_demand') {
      if (selection.autoMode) {
        // Auto 模式，值为 "-1"
        headers['X-Bizyair-Backend-Id'] = '-1';
      } else if (selection.queueId) {
        // 选择了具体的专属队列，使用队列 ID（转为字符串）
        headers['X-Bizyair-Backend-Id'] = String(selection.queueId);
      }
    }

    // 格式化 headers 为 JSON 字符串（所有值都是字符串）
    const headersStr = Object.entries(headers)
      .map(([key, value]) => `        "${key}": "${value}"`)
      .join(',\n');

    return `{
  "mcpServers": {
    "${data.config_name}": {
      "url": "${data.url}",
      "headers": {
${headersStr}
      }
    }
  }
}`;
  };

  const handleCopyConfig = () => {
    navigator.clipboard.writeText(generateConfigExample());
    toast({
      title: '已复制到剪贴板',
      description: '配置代码已复制到剪贴板',
      className: 'bg-green-500/60 text-white border-green-600',
    });
  };

  return (
    <div className="bg-slate-900 rounded-md p-4 flex flex-col gap-2 opacity-100">
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-semibold">安装</h3>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-medium text-slate-300 mb-2">📋 JSON Configuration</h4>
          <p className="text-xs text-slate-400 mb-2">MCP服务器配置（所有客户端通用）</p>
        </div>
        <McpQueueSelector />
      </div>

      <div className="rounded-md overflow-hidden bg-slate-800">
        <div className="flex items-center justify-between px-3 pt-2 bg-slate-800">
          <span className="text-xs text-slate-300">JSON</span>
          <Button
            onClick={handleCopyConfig}
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
          >
            <Copy className="w-3 h-3 mr-1" />
            复制
          </Button>
        </div>
        <Highlight theme={themes.vsDark} code={generateConfigExample()} language={'json' as any}>
          {({ className, style, tokens, getLineProps, getTokenProps }: any) => (
            <pre
              className={className}
              style={{
                ...style,
                margin: 0,
                padding: '1rem',
                fontSize: '0.75rem',
                lineHeight: '1rem',
                backgroundColor: 'transparent',
                whiteSpace: 'pre',
                overflowX: 'auto',
                color: '#e2e8f0',
                scrollbarWidth: 'thin',
                scrollbarColor: '#64748b #374151',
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

      <div className="text-xs text-slate-400 flex flex-col gap-2">
        <div className="flex items-start gap-1 rounded-lg p-2 border bg-[#EAB3081A] border-[#EAB308]">
          <span>💡</span>
          <span>请在上述配置中替换您的apikey，注意保管，避免外泄</span>
        </div>
      </div>

      <div className="text-xs text-slate-400 flex flex-col gap-2">
        <div className="flex items-start gap-1 rounded-lg p-2 border bg-[#EAB3081A] border-[#EAB308]">
          <span>💡</span>
          <span>如MCP客户端需配置类型，请选择Streamable HTTP</span>
        </div>
      </div>
      {isUsingOnDemandQueue && (
        <div className="text-xs text-slate-400 flex flex-col gap-2">
          <div className="flex items-start gap-1 rounded-lg p-2 border bg-[#8B5CF61A] border-[#8B5CF6]">
            <span>💡</span>
            <span>
              上述配置使用了专属实例，请您注意
              <span
                className="font-bold text-white cursor-pointer hover:text-purple-400 transition-colors mx-1"
                onClick={() => window.open('/user/instances', '_blank')}
              >
                实例过期时间
              </span>
            </span>
          </div>
        </div>
      )}

      <div className="text-xs text-slate-400 flex flex-col gap-2">
        <div className="flex items-start gap-1 rounded-lg p-2 border bg-[#6E29F61A] border-[#6E29F6]">
          <span>💡</span>
          <span>若未显示绿色状态，请尝试重启客户端</span>
        </div>
      </div>
    </div>
  );
}
