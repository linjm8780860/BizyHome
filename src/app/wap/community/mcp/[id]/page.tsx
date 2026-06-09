'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { Copy, ArrowLeft, ThumbsUp, Star, Share2 } from 'lucide-react';
import { McpDetailData, McpTool, McpProperty } from '@/types/mcp';
import { isLoginPermit } from '@/utils/utils';
import { Highlight, themes } from 'prism-react-renderer';
import { useQueueStore } from '@/store/queueStore';
import mcpIcon from '@/assets/images/MCP.svg';
import Image from 'next/image';

export default function McpDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const mcpId = params?.id as string;

  const [detailData, setDetailData] = useState<McpDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [isForked, setIsForked] = useState(false);
  const [liking, setLiking] = useState(false);

  const HIGHLIGHT_TARGET = 'YOUR-API-KEY';
  const type = 'MCP_OPENAPI';

  // 获取当前选择的队列
  const selections = useQueueStore(state => state.selections);
  const selection = selections[type] || { queueType: 'share' as const, autoMode: true };

  // 获取MCP详情数据
  const fetchMcpDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await clientFetch(`/x/v1/mcp_server/${mcpId}/detail`, {
        method: 'GET',
      });
      if (response?.code === 401) {
        setError('请先登录');
      }
      if (response?.data) {
        setDetailData(response.data);
        setIsLiked(response.data.liked);
        setIsForked(response.data.forked);
      }
    } catch {
      setError('获取MCP详情失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mcpId) {
      fetchMcpDetail();
    }
  }, [mcpId]);

  // 点赞操作
  const handleLike = async () => {
    if (liking) return;
    const prevLiked = isLiked;
    const prevCount = detailData?.counter.liked_count;
    const nextLiked = !prevLiked;

    setIsLiked(nextLiked);
    setDetailData(prev => {
      const updated = prev
        ? {
            ...prev,
            counter: {
              ...prev.counter,
              liked_count: String(
                Math.max(0, (parseInt(prev.counter.liked_count || '0') || 0) + (nextLiked ? 1 : -1))
              ),
            },
          }
        : prev;
      return updated;
    });

    setLiking(true);
    const res = await clientFetch(`/x/v1/mcp_server/${mcpId}/like`, {
      method: 'POST',
    });

    if (!res || res.code !== 20000) {
      setIsLiked(prevLiked);
      setDetailData(prev => {
        const reverted =
          prev && typeof prevCount !== 'undefined'
            ? {
                ...prev,
                counter: { ...prev.counter, liked_count: String(prevCount) },
              }
            : prev;
        return reverted;
      });
      setLiking(false);
      return;
    }

    toast({
      title: nextLiked ? '点赞成功' : '取消点赞成功',
      className: 'bg-green-500/60 text-white border-green-600',
      duration: 1000,
    });
    setLiking(false);
  };

  // 收藏操作
  const handleFork = async () => {
    if (!detailData) return;
    const endpoint = `/bizy_models/versions/${detailData.bizy_model_version_id}/fork`;
    const method = isForked ? 'DELETE' : 'POST';

    const result = await clientFetch(`/x/v1${endpoint}`, {
      method,
      body: { model_version_id: detailData.bizy_model_version_id },
    });

    if (result && result.code === 20000) {
      setDetailData((prev: any) => {
        const updated = prev
          ? {
              ...prev,
              forked: !isForked,
              counter: {
                ...prev.counter,
                forked_count: String(
                  Math.max(0, parseInt(prev.counter?.forked_count || '0') + (isForked ? -1 : 1))
                ),
              },
            }
          : null;
        return updated;
      });
      setIsForked(prev => !prev);
      toast({
        title: isForked ? '取消收藏成功' : '收藏成功',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 1000,
      });
    }
  };

  // 复制当前页面链接进行分享
  const handleCopyUrl = () => {
    const currentUrl = window.location.href;
    navigator.clipboard.writeText(currentUrl);
    toast({
      title: '已复制分享链接到剪贴板',
      className: 'bg-green-500/60 text-white border-green-600',
      duration: 1000,
    });
  };

  // 动态生成 JSON 配置文件代码
  const generateConfigExample = () => {
    const headers: any = {
      Authorization: 'Bearer YOUR-API-KEY',
    };
    if (selection.queueType === 'on_demand') {
      if (selection.autoMode) {
        headers['X-Bizyair-Backend-Id'] = '-1';
      } else if (selection.queueId) {
        headers['X-Bizyair-Backend-Id'] = String(selection.queueId);
      }
    }
    const headersStr = Object.entries(headers)
      .map(([key, value]) => `        "${key}": "${value}"`)
      .join(',\n');

    const configStr = `{
  "mcpServers": {
    "${detailData?.config_name || 'mcp-server'}": {
      "url": "${detailData?.url || ''}",
      "headers": {
${headersStr}
      }
    }
  }
}`;
    return configStr;
  };

  // 复制代码配置
  const handleCopyConfig = () => {
    navigator.clipboard.writeText(generateConfigExample());
    toast({
      title: '已复制配置到剪贴板',
      description: '配置代码已复制',
      className: 'bg-green-500/60 text-white border-green-600',
    });
  };

  // 渲染参数项 - 单 return 保证
  const renderPropertyItem = (prop: McpProperty) => {
    const requiredBadge = prop.required ? (
      <span className="bg-[#cf1322] text-white text-[8px] px-1 py-0.5 rounded ml-1.5 font-semibold">
        必填
      </span>
    ) : null;

    return (
      <div
        key={prop.id}
        className="bg-[#334155] rounded-lg p-3 border border-[#475569] flex flex-col gap-2"
      >
        <div className="flex items-center">
          <span className="text-xs font-semibold text-slate-100">
            {prop.field_label || prop.variable_name}
          </span>
          <span className="bg-[#475569] text-slate-200 text-[9px] px-1 py-0.5 rounded ml-2 font-mono">
            {prop.variable_type}
          </span>
          {requiredBadge}
        </div>
        <div className="bg-[#1e293b] p-2 rounded border border-[#334155]">
          <code className="text-[10px] text-sky-300 font-mono leading-relaxed block break-all">
            &quot;{prop.variable_name}&quot;: &quot;{prop.variable_desc || '无描述'}&quot;
          </code>
        </div>
      </div>
    );
  };

  // 渲染工具项 - 单 return 保证
  const renderToolCard = (tool: McpTool) => {
    return (
      <div
        key={tool.id}
        className="bg-[#1e293b] rounded-lg p-4 flex flex-col gap-3 border border-[#334155] shadow-lg"
      >
        {/* 工具名称 */}
        <div className="flex flex-col gap-1">
          <h4 className="text-sm font-bold text-slate-100 font-mono break-all">{tool.name}</h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">{tool.intro || '无描述'}</p>
        </div>

        {/* 参数列表 */}
        <div className="flex flex-col gap-2 mt-2">
          <h5 className="text-[11px] font-semibold text-slate-300">参数列表</h5>
          {tool.properties && tool.properties.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {tool.properties.map(prop => renderPropertyItem(prop))}
            </div>
          ) : (
            <span className="text-[10px] text-slate-500 italic">此工具无参数</span>
          )}
        </div>
      </div>
    );
  };

  // 渲染黄色提示框 - 单 return 保证
  const renderTipBox = (text: string) => {
    return (
      <div className="flex items-start gap-1.5 rounded-lg p-2.5 border bg-[#EAB3081A] border-[#EAB308]">
        <span className="text-xs">💡</span>
        <span className="text-[10px] text-slate-300 leading-relaxed font-medium">{text}</span>
      </div>
    );
  };

  // 渲染详情主页面 - 单 return 保证
  const renderMainContent = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center h-screen bg-[#020617]">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      );
    }

    if (error || !detailData) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-[#020617] text-white px-6">
          <p className="text-red-400 text-sm mb-4 font-semibold">{error || 'MCP详情不存在'}</p>
          <Button
            onClick={() => router.push('/community/mcp')}
            variant="outline"
            className="text-xs border-[#334155] bg-slate-900"
          >
            返回列表
          </Button>
        </div>
      );
    }

    const tipTexts = [
      '请在上述配置中替换您的apikey，注意保管，避免外泄',
      '如MCP客户端需配置类型，请选择Streamable HTTP',
      '若未显示绿色状态，请尝试重启客户端',
    ];

    return (
      <div className="h-screen flex flex-col bg-[#020617] text-white">
        {/* 顶部返回与分享头部 */}
        <div className="flex-shrink-0 px-4 py-3 flex items-center justify-between border-b border-[#1e293b] bg-[#020617]">
          <button
            onClick={() => router.push('/community/mcp')}
            className="w-8 h-8 rounded-lg bg-[#0f172a] border border-[#334155] flex items-center justify-center text-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-slate-200">MCP 服务器详情</span>
          <button
            onClick={handleCopyUrl}
            className="w-8 h-8 rounded-lg bg-[#0f172a] border border-[#334155] flex items-center justify-center text-slate-300"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* 主体滚动区 */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-20">
          {/* 基本信息和时间卡片 */}
          <div className="flex flex-col gap-2">
            <div className="flex gap-3 items-center">
              <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-lg bg-[#0f172a] border border-[#334155]">
                {detailData.icon && detailData.icon.startsWith('https') ? (
                  <img
                    src={detailData.icon}
                    alt={detailData.name}
                    className="w-full h-full object-cover rounded"
                  />
                ) : (
                  <Image src={mcpIcon} alt="MCP" width={24} height={24} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-base font-bold text-slate-100 truncate">{detailData.name}</h1>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                  发布时间：{new Date(detailData.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* 作者信息卡片 */}
          <div className="bg-[#0f172a] rounded-lg p-3 border border-[#334155] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src={
                  detailData.user_avatar ||
                  'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'
                }
                alt=""
                className="w-7 h-7 rounded-full border border-[#475569]"
              />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-200">{detailData.user_name}</span>
                <span className="text-[9px] text-slate-400 mt-0.5">
                  {detailData.user_intro || '这位作者很懒，什么都没写'}
                </span>
              </div>
            </div>
          </div>

          {/* 说明卡片 */}
          <div className="bg-[#0f172a] rounded-lg p-4 border border-[#334155] flex flex-col gap-2">
            <h3 className="text-xs font-bold text-slate-100 border-b border-[#1e293b] pb-1.5">
              说明
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed font-medium whitespace-pre-line">
              {detailData.intro || detailData.description || '暂无说明'}
            </p>
          </div>

          {/* 安装配置卡片 */}
          <div className="bg-[#0f172a] rounded-lg p-4 border border-[#334155] flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-xs font-bold text-slate-100">安装</h3>
              <p className="text-[9px] text-slate-500">
                JSON Configuration | MCP服务器配置 (所有客户端通用)
              </p>
            </div>

            {/* 代码容器 */}
            <div className="rounded-lg overflow-hidden bg-[#1e293b] border border-[#334155]">
              <div className="flex items-center justify-between px-3 py-2 bg-[#1e293b] border-b border-[#334155]">
                <span className="text-[10px] text-slate-400 font-semibold font-mono">JSON</span>
                <Button
                  onClick={handleCopyConfig}
                  variant="outline"
                  size="sm"
                  className="h-6 px-2.5 text-[10px] bg-slate-900 border-[#334155] hover:bg-slate-800 text-slate-300 font-medium"
                >
                  <Copy className="w-2.5 h-2.5 mr-1" />
                  复制
                </Button>
              </div>
              <Highlight
                theme={themes.vsDark}
                code={generateConfigExample()}
                language={'json' as any}
              >
                {({ className, style, tokens, getLineProps, getTokenProps }: any) => (
                  <pre
                    className={className}
                    style={{
                      ...style,
                      margin: 0,
                      padding: '0.75rem',
                      fontSize: '0.65rem',
                      lineHeight: '0.9rem',
                      backgroundColor: 'transparent',
                      whiteSpace: 'pre',
                      overflowX: 'auto',
                      color: '#cbd5e1',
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
                              <span
                                key={key}
                                className={tokenProps.className}
                                style={tokenProps.style}
                              >
                                {parts.map((part, idx) => (
                                  <span key={idx}>
                                    {part && (
                                      <span
                                        className={tokenProps.className}
                                        style={tokenProps.style}
                                      >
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

            {/* 黄色提示区域 */}
            <div className="flex flex-col gap-2">{tipTexts.map(text => renderTipBox(text))}</div>
          </div>

          {/* 工具列表 */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-100 flex items-center">
                工具
                <span className="bg-[#1e293b] text-slate-400 text-[8px] font-normal px-1.5 py-0.5 rounded ml-2 border border-[#334155]">
                  {detailData.tools?.length || 0}个工具
                </span>
              </h3>
            </div>
            {detailData.tools && detailData.tools.length > 0 ? (
              <div className="flex flex-col gap-3.5">
                {detailData.tools.map(tool => renderToolCard(tool))}
              </div>
            ) : (
              <div className="bg-[#0f172a] rounded-lg p-4 border border-[#334155] text-center text-[10px] text-slate-500 italic">
                此 MCP 服务器无工具
              </div>
            )}
          </div>
        </div>

        {/* 底部悬浮操作栏（隐藏运行 AI 应用按钮，平分显示点赞与收藏） */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#0f172a] border-t border-[#1e293b] flex items-center px-4 gap-3.5 z-40 shadow-[0_-4px_12px_rgba(0,0,0,0.5)]">
          {/* 点赞按钮 */}
          <Button
            onClick={() => isLoginPermit(handleLike)}
            className={`flex-1 h-10 text-xs rounded-lg flex items-center justify-center gap-2 border font-semibold transition-all ${
              isLiked
                ? 'bg-[#EAB3081A] border-[#EAB308] text-[#EAB308] hover:bg-[#EAB3081A]'
                : 'bg-[#1e293b] border-[#334155] text-slate-300 hover:bg-[#1e293b]/70'
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
            <span>点赞 ({detailData.counter?.liked_count || 0})</span>
          </Button>

          {/* 收藏按钮 */}
          <Button
            onClick={() => isLoginPermit(handleFork)}
            className={`flex-1 h-10 text-xs rounded-lg flex items-center justify-center gap-2 border font-semibold transition-all ${
              isForked
                ? 'bg-[#8B5CF61A] border-[#8B5CF6] text-[#8B5CF6] hover:bg-[#8B5CF61A]'
                : 'bg-[#1e293b] border-[#334155] text-slate-300 hover:bg-[#1e293b]/70'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isForked ? 'fill-current' : ''}`} />
            <span>
              {isForked ? '取消收藏' : '收藏'} ({detailData.counter?.forked_count || 0})
            </span>
          </Button>
        </div>
      </div>
    );
  };

  return renderMainContent();
}
