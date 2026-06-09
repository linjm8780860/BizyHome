'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { clientFetch } from '@/utils/clientFetch';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCoinAmount } from '@/lib/utils';
import VTooltip from '@/components/pc/models/vTooltip';
import MarkdownEditor from '@/components/common/markdown/Index';
import type { ListItem, BaseWidgetSelectConfig } from './configs/BaseConfig';
import { cn } from '@/utils/utils';
import { fetchWorkflowJson } from '@/utils/workflowUtils';
import { TagList } from './TagList';

import playIcon from '@/assets/images/icon-model-play.svg';
import downloadIcon from '@/assets/images/icon-model-download.svg';
import likeIcon from '@/assets/images/icon-model-like.svg';
import forkIcon from '@/assets/images/icon-model-star.svg';
import copyIcon from '@/assets/images/icon-model-copy.svg';
import reviewState1 from '@/assets/images/review_state1.svg';
import reviewState2 from '@/assets/images/review_state2.svg';
import loadWorkflow from '@/assets/images/load-workflow.svg';
import shareIcon from '@/assets/images/ri--share-line.svg';
import { X } from 'lucide-react';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { toast } from '@/components/ui/use-toast';
import MediaSwiper from '@/components/community/MediaSwiper';

interface DetailDialogProps {
  open: boolean;
  item: ListItem | null;
  currentTab?: string;
  config?: BaseWidgetSelectConfig;
  cacheKey: string;
  onClose: () => void;
  onLoad: (item: ListItem) => void;
}

const typeColors: Record<string, string> = {
  Checkpoint: 'rgba(109, 40, 217, 0.4)',
  LoRA: 'rgba(244, 63, 94, 0.4)',
  Controlnet: 'rgba(255, 255, 255, 0.4)',
  VAE: 'rgba(234, 179, 8, 0.4)',
  UNet: 'rgba(168, 85, 247, 0.4)',
  CLIP: 'rgba(251, 146, 60, 0.4)',
  Upscaler: 'rgba(69, 244, 63, 0.4)',
  Detection: 'rgba(34, 197, 94, 0.4)',
  Other: 'rgba(156, 163, 175, 0.4)',
  Embeddings: 'rgba(0, 26, 255, 0.4)',
  Workflow: 'rgba(0, 178, 255, 0.4)',
};

const StatItem = ({ icon, count, alt }: { icon: any; count?: number; alt: string }) => (
  <div className="bg-slate-800 rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px]">
    <Image src={icon} alt={alt} width={12} height={12} />
    <span className="text-xs">{formatCoinAmount(count as number) || '0'}</span>
  </div>
);

const TableRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex w-full">
    <div className="w-[100px] p-4 whitespace-nowrap text-slate-500">{label}</div>
    <div className="flex-1 p-4 flex items-center overflow-auto">{children}</div>
  </div>
);

export default function DetailDialog({
  open,
  item,
  currentTab,
  config,
  onClose,
  onLoad,
  cacheKey,
}: DetailDialogProps) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [currentVersion, setCurrentVersion] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>('');
  const [showMoreButton, setShowMoreButton] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && item) {
      fetchModelDetail();
    } else {
      setDetail(null);
      setCurrentVersion(null);
      setActiveTab('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item]);

  const fetchModelDetail = async () => {
    if (!item) return;
    setLoading(true);
    try {
      let source = 'publicity';
      if (currentTab === 'posts') {
        source = 'my';
      } else if (currentTab === 'forked') {
        source = 'my_fork';
      } else if (currentTab === 'community') {
        source = 'publicity';
      }
      const modelId = item.id;
      const result = await clientFetch(`/x/v1/bizy_models/${modelId}/detail?source=${source}`);

      if (result?.code === 20000 && result?.data) {
        if (result.data.versions?.length > 0) {
          console.log(currentTab, 'currentTab result.data.versions[0');
          if (currentTab === 'my_fork') {
            result.data.versions[0].forked = true;
            console.log(result.data.versions[0], 'result.data.versions[0]');
          }
          setCurrentVersion(result.data.versions[0]);
          setActiveTab(result.data.versions[0].id);
        }
        setDetail(result.data);
      }
    } catch (error) {
      console.error('获取模型详情失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkContainerHeight = useCallback(() => {
    if (!tabsContainerRef.current || !detail?.versions) return;

    const container = tabsContainerRef.current;
    const containerHeight = container.scrollHeight;
    const singleLineHeight = 40;
    const needsMoreButton = containerHeight > singleLineHeight;
    setShowMoreButton(needsMoreButton);
  }, [detail?.versions]);

  useEffect(() => {
    if (detail?.versions) {
      setTimeout(() => {
        checkContainerHeight();
      }, 100);
    }

    const resizeObserver = new ResizeObserver(() => {
      checkContainerHeight();
    });

    if (tabsContainerRef.current) {
      resizeObserver.observe(tabsContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [checkContainerHeight, detail?.versions]);

  const handleTabChange = (versionId: string) => {
    const version = detail?.versions?.find((v: any) => v.id === versionId);
    if (version) {
      setCurrentVersion(version);
      setActiveTab(versionId);
    }
  };

  const handleToggleExpansion = () => {
    setIsExpanded(!isExpanded);
  };

  const handleTagClick = (tagId: string) => {
    console.log(tagId);
  };

  const handleCopy = (text: string) => {
    if (!navigator.clipboard) {
      return;
    }
    navigator.clipboard.writeText(text).catch(error => {
      console.error('复制失败:', error);
    });
  };

  const formatSize = (size?: number) => {
    if (!size) return '0 KB';
    const kb = size / 1024;
    if (kb < 1024) return `${kb.toFixed(2)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(2)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  const handleDownloadWorkflow = async () => {
    if (!currentVersion?.id || !currentVersion?.sign) {
      console.error('Missing required parameters for workflow download');
      return;
    }

    try {
      const workflowJson = await fetchWorkflowJson(currentVersion.id, currentVersion.sign);
      const jsonString = JSON.stringify(workflowJson, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${detail?.name || 'workflow'}-${currentVersion.version || 'v1'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setDetail((prev: any) =>
        prev
          ? {
              ...prev,
              counter: {
                ...prev.counter,
                downloaded_count:
                  (prev.counter.downloaded_count ? prev.counter.downloaded_count : 0) + 1,
              },
            }
          : null
      );
    } catch (error) {
      console.error('Error downloading workflow:', error);
    }
  };

  const sliceString = (str?: string, len: number = 20) => {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '...' : str;
  };

  const handleFork = async () => {
    if (!currentVersion) return;

    const endpoint = `/bizy_models/versions/${currentVersion.id}/fork`;
    const forked = currentVersion.forked || false;
    const method = forked ? 'DELETE' : 'POST';

    const result = await clientFetch(`/x/v1${endpoint}`, {
      method,
      body: { model_version_id: currentVersion.id },
    });

    if (result && result.code === 20000) {
      // 更新当前版本状态
      setCurrentVersion((prev: any) =>
        prev
          ? {
              ...prev,
              forked: !forked,
            }
          : null
      );
      const delta = forked ? -1 : 1;
      setDetail((prev: any) =>
        prev
          ? {
              ...prev,
              counter: {
                ...prev.counter,
                forked_count: (prev.counter.forked_count ? prev.counter.forked_count : 0) + delta,
              },
            }
          : null
      );

      // 在"我的收藏"界面下取消收藏成功后，显示提示并跳转
      if (currentTab === 'my_fork' && forked) {
        toast({
          variant: 'default',
          title: '取消收藏成功',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 3000,
        });
        // 延迟跳转，让用户看到成功提示
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    }
  };

  const handleShare = async () => {
    if (!navigator.clipboard) {
      showErrorToast('浏览器不支持自动复制');
      return;
    }
    const res = await clientFetch(`/x/v1/share`, {
      method: 'POST',
      body: {
        type: 'bizy_model_version',
        biz_id: currentVersion?.id,
      },
    });
    if (res.data.code) {
      const text = `快来看看 【${currentVersion?.user_name}】 的 BizyAir 精彩${item?.metadata?.type === 'Workflow' ? '工作流' : '模型'}吧 【${location.origin}/community/models/${currentTab}/${item?.id}?share_code=${res.data.code}】`;
      navigator.clipboard
        .writeText(text)
        .then(() => showSuccessToast('复制成功'))
        .catch(error => {
          console.error('复制失败:', error);
          showErrorToast('复制失败');
        });
    }
  };

  const handleLike = async () => {
    if (!currentVersion) return;
    const res = await clientFetch(`/x/v1/bizy_models/versions/${currentVersion.id}/like`, {
      method: 'POST',
      body: {
        model_version_id: currentVersion.id,
      },
    });
    if (!res || res.code !== 20000) {
      return;
    }
    const delta = currentVersion.liked ? -1 : 1;

    if (currentVersion.counter) {
      currentVersion.counter.liked_count = Math.max(
        0,
        (currentVersion.counter.liked_count || 0) + delta
      );
      setCurrentVersion((prev: any) =>
        prev
          ? {
              ...prev,
              liked: !prev.liked,
            }
          : null
      );
    }
    setDetail((prev: any) =>
      prev
        ? {
            ...prev,
            counter: {
              ...prev.counter,
              liked_count: (prev.counter.liked_count ? prev.counter.liked_count : 0) + delta,
            },
          }
        : null
    );
  };

  if (!open) return null;
  const dialogContent = (
    <div
      className="fixed inset-0 z-[99] flex items-center justify-center"
      onClick={e => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={cn(
          'relative max-w-[90%] w-full h-[85vh] p-0 overflow-hidden bg-slate-950 p-8',
          'rounded-[16px] flex flex-col'
        )}
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-50 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none text-white hover:text-gray-300"
          aria-label="关闭"
        >
          <X className="h-5 w-5" />
        </button>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-white">加载中...</div>
          </div>
        ) : detail ? (
          <div className="flex-1 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [-webkit-scrollbar]:hidden">
            <div className="w-full box-border">
              <main className="w-[88%] mx-auto px-4 pr-10 py-5">
                {/* 标题和基本信息 */}
                <header className="mb-6 w-full">
                  {/* 标题和统计信息 */}
                  <div className="flex items-center gap-2 mb-2">
                    <VTooltip content={detail.name}>
                      <h1 className="text-lg font-semibold cursor-default inline-block max-w-full">
                        {sliceString(detail.name, 60)}
                      </h1>
                    </VTooltip>

                    <div className="flex gap-2">
                      {detail.type !== 'Workflow' ? (
                        <StatItem
                          icon={playIcon}
                          count={detail.counter?.used_count}
                          alt="Play Count"
                        />
                      ) : (
                        <StatItem
                          icon={downloadIcon}
                          count={detail.counter?.downloaded_count}
                          alt="Download Count"
                        />
                      )}
                      <StatItem
                        icon={forkIcon}
                        count={detail.counter?.forked_count}
                        alt="Fork Count"
                      />
                      <StatItem
                        icon={likeIcon}
                        count={detail.counter?.liked_count}
                        alt="Like Count"
                      />
                    </div>
                  </div>
                  <div className="gap-2">
                    <div className="text-xs text-slate-500 mt-1 w-60 mb-3">
                      <span>创建: {currentVersion?.created_at}</span>
                      <span className="ml-5">更新: {currentVersion?.updated_at}</span>
                    </div>
                    {detail.type === 'Workflow' &&
                      detail.versions?.filter((version: any) => version.draft_id).length > 0 && (
                        <VTooltip content="可在线运行">
                          <span className="text-xs text-white bg-[#7C3AED] px-1 inline-block h-[18px] rounded mr-2 cursor-pointer">
                            ☁️
                          </span>
                        </VTooltip>
                      )}
                    {/* 标签展示 */}
                    {detail.tags && detail.tags.length > 0 && (
                      <TagList tagIds={detail.tags} onTagClick={handleTagClick} maxVisible={6} />
                    )}
                  </div>
                  {/* 版本选择 */}
                  <div className="w-full pt-1">
                    <div className="flex items-start justify-between w-full">
                      <div className="flex-1">
                        <div className="flex items-start gap-2">
                          <div
                            ref={tabsContainerRef}
                            className={`flex-1 transition-all duration-300 ${
                              isExpanded ? 'h-auto' : 'h-[32px] overflow-hidden'
                            }`}
                          >
                            <Tabs
                              value={activeTab}
                              onValueChange={handleTabChange}
                              className="w-full"
                            >
                              <TabsList className="bg-transparent border-none p-0 h-auto flex-wrap justify-start gap-1">
                                {detail.versions?.map((version: any) => (
                                  <TabsTrigger
                                    key={version.id}
                                    value={version.id}
                                    className="data-[state=active]:bg-[#7C3AED] data-[state=active]:text-white data-[state=inactive]:bg-slate-800 data-[state=inactive]:text-slate-300 data-[state=inactive]:hover:bg-slate-700 border-none rounded-md px-3 py-1 text-sm font-medium transition-all whitespace-normal break-words"
                                  >
                                    {version.version}
                                  </TabsTrigger>
                                ))}
                              </TabsList>
                            </Tabs>
                          </div>
                          {showMoreButton && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleToggleExpansion}
                              className="text-xs bg-slate-800 hover:bg-slate-700 flex-shrink-0 h-7"
                            >
                              {isExpanded ? '收起' : `更多版本 (${detail.versions.length - 5}+)`}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </header>

                {/* 主内容区域 */}
                <div className="flex md:flex-row mx-auto w-full justify-between gap-10">
                  {/* 左侧图片和介绍区域 */}
                  <section className="w-[54%]">
                    <div className="flex flex-col mb-4">
                      {loading ? (
                        <div className="mb-4 animate-pulse bg-slate-800 rounded-lg w-full aspect-[4/3]" />
                      ) : (
                        currentVersion?.cover_urls?.[0] && (
                          <MediaSwiper
                            coverUrls={currentVersion.cover_urls}
                            alt={detail.name}
                            maxHeight={600}
                            noDetail={true}
                          />
                        )
                      )}
                    </div>

                    {currentVersion?.intro && (
                      <div className="prose prose-invert max-w-none [&_a]:text-blue-500 [&_a:hover]:text-blue-400 overflow-hidden">
                        <MarkdownEditor
                          previewMode={true}
                          value={currentVersion.intro}
                          onChange={() => {}}
                        />
                      </div>
                    )}
                  </section>

                  {/* 右侧信息区域 */}
                  <aside className="flex flex-col gap-4 w-[36%]">
                    {currentVersion && (
                      <>
                        {/* 运行按钮 */}
                        {config && item && (
                          <Button
                            onClick={() => {
                              if (item && currentVersion && item.metadata) {
                                // 使用当前选中的版本信息创建新的item对象
                                const updatedMetadata: Record<string, any> = {
                                  ...item.metadata,
                                  version: currentVersion,
                                };

                                if (item.metadata.model) {
                                  updatedMetadata.model = {
                                    ...item.metadata.model,
                                    name: currentVersion.file_name,
                                  };
                                }

                                const currentItem = {
                                  ...item,
                                  metadata: updatedMetadata,
                                };
                                console.log(currentItem);
                                onLoad(currentItem);
                              }
                            }}
                            disabled={
                              detail.type === 'Other' && !cacheKey.startsWith('model-select')
                            }
                            variant="outline"
                            className={`w-full bg-[#6D28D9] hover:bg-[#6D28D9] rounded-md text-white text-sm`}
                          >
                            <Image
                              src={loadWorkflow}
                              alt="Load Icon"
                              width={20}
                              height={20}
                              className="mr-1"
                            />
                            {config.getActionLabel?.(item) || '应用'}
                          </Button>
                        )}
                        {/* 操作组 */}
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            className={`w-full  rounded-md text-white  bg-slate-800 hover:bg-slate-800/80 text-sm ${currentVersion?.forked ? 'bg-[#6D28D9] hover:bg-[#6D28D9]/80' : ''}`}
                            onClick={handleFork}
                            aria-label="收藏"
                          >
                            <Image
                              src={forkIcon}
                              alt="Star Icon"
                              width={20}
                              height={20}
                              className="mr-1"
                            />
                            {currentVersion?.forked ? '取消收藏' : '收藏'}
                          </Button>
                          <Button
                            variant="outline"
                            className="w-full  rounded-md text-white  bg-slate-800 hover:bg-slate-800/80 text-sm"
                            onClick={handleShare}
                            aria-label="分享"
                          >
                            <Image
                              src={shareIcon}
                              alt="Share Icon"
                              width={20}
                              height={20}
                              className="mr-1"
                            />
                          </Button>
                          <Button
                            variant="outline"
                            className={`w-full  rounded-md text-white  bg-slate-800 hover:bg-slate-800/80 text-sm ${currentVersion?.liked ? 'bg-[#6D28D9] hover:bg-[#6D28D9]/80' : ''}`}
                            onClick={handleLike}
                            aria-label="点赞"
                          >
                            <Image
                              src={likeIcon}
                              alt="Like Icon"
                              width={20}
                              height={20}
                              className="mr-1"
                            />
                          </Button>
                        </div>
                        {/* 用户信息 */}
                        <div className="p-4 rounded-sm flex items-center gap-3 bg-slate-900">
                          <div className="w-8 h-8 rounded-full bg-gray-600 overflow-hidden flex items-center justify-center">
                            {currentVersion.original_user_avatar || currentVersion.user_avatar ? (
                              <Image
                                src={
                                  (currentVersion.original_user_avatar ||
                                    currentVersion.user_avatar) as string
                                }
                                alt={
                                  currentVersion.original_user_name ||
                                  currentVersion.user_name ||
                                  '用户头像'
                                }
                                width={32}
                                height={32}
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <span className="text-white text-lg">
                                {(
                                  currentVersion.original_user_name || currentVersion.user_name
                                )?.slice(0, 2) || '用户'}
                              </span>
                            )}
                          </div>
                          <div className="text-white text-sm">
                            {currentVersion.original_user_name || currentVersion.user_name}
                          </div>
                        </div>
                        {/* 模型属性表格 */}
                        <div className="bg-slate-900 rounded-md p-4">
                          <div className="rounded-md text-[#F9FAFB] text-sm">
                            <TableRow label="类型">
                              <span
                                className="inline-flex px-2.5 py-0.5 rounded-full text-sm"
                                style={{
                                  background: typeColors[detail.type] || typeColors.Other,
                                }}
                              >
                                {detail.type}
                              </span>
                            </TableRow>

                            <TableRow label="基础模型">{currentVersion.base_model || '-'}</TableRow>

                            <TableRow label="发布时间">{currentVersion.created_at || '-'}</TableRow>
                            {(detail?.type === 'LoRA' || detail?.type === 'Checkpoint') && (
                              <TableRow label="审查结果">
                                <VTooltip
                                  content={
                                    currentVersion?.review_result !== 'Unknown' &&
                                    currentVersion?.review_state !== -1
                                      ? currentVersion?.review_result
                                      : '未知基础模型类型'
                                  }
                                >
                                  {currentVersion?.review_state === 1 ? (
                                    <Image
                                      src={reviewState1}
                                      alt="审查结果"
                                      width={20}
                                      height={20}
                                    />
                                  ) : (
                                    <Image
                                      src={reviewState2}
                                      alt="审查结果"
                                      width={20}
                                      height={20}
                                    />
                                  )}
                                </VTooltip>
                                {currentVersion?.review_state === 1 ? (
                                  <div className="flex items-center gap-1 flex-1 text-ellipsis overflow-hidden whitespace-nowrap">
                                    <span className="text-green-500">已验证</span>
                                    <span className="text-gray-500">
                                      {currentVersion?.review_at
                                        ? currentVersion.review_at.replace(/-/g, '/').split(' ')[0]
                                        : ''}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-red-500">未验证</span>
                                )}
                              </TableRow>
                            )}
                            <TableRow label="文件签名">
                              <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                                {currentVersion.sign || '-'}
                              </span>
                              {currentVersion.sign && (
                                <span onClick={() => handleCopy(currentVersion.sign || '')}>
                                  <Image
                                    src={copyIcon}
                                    alt="Copy Icon"
                                    width={20}
                                    height={20}
                                    className="cursor-pointer hover:opacity-80 ml-2 w-5 h-5"
                                  />
                                </span>
                              )}
                            </TableRow>
                          </div>
                        </div>

                        {/* 文件信息 */}
                        <div className="bg-slate-900 rounded-md p-4">
                          <div className="rounded-md">
                            <div className="p-2 flex items-center text-[#F9FAFB] text-xs">
                              <span className="flex-1 overflow-hidden flex items-center gap-2">
                                <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                                  {currentVersion.file_name ? currentVersion.file_name : '-'}
                                </span>
                                <span className="text-nowrap">
                                  ({formatSize(currentVersion.file_size)})
                                </span>
                              </span>
                              {detail.type === 'Workflow' && (
                                <VTooltip content="下载">
                                  <span onClick={handleDownloadWorkflow}>
                                    <Image
                                      src={downloadIcon}
                                      alt="Download Icon"
                                      width={20}
                                      height={20}
                                      className="cursor-pointer hover:opacity-80 ml-2 w-5 h-5"
                                    />
                                  </span>
                                </VTooltip>
                              )}
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </aside>
                </div>
              </main>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-white">加载失败</div>
          </div>
        )}
      </div>

      <style jsx>{`
        :global(.moore) {
          background: #ff681f;
        }
        :global(.moore:hover) {
          background: #ff681f;
        }
      `}</style>
    </div>
  );

  if (typeof window === 'undefined') {
    return null;
  }

  return createPortal(dialogContent, document.body);
}
