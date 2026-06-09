'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { clientFetch } from '@/utils/clientFetch';
import Image from 'next/image';
// import HomeHead from "@/components/pc/models/homeHead";
// import HomeFoot from "@/components/pc/models/homeFoot";
import React from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import { useToast } from '@/components/ui/use-toast';
import VTooltip from '@/components/pc/models/vTooltip';
import { vConfirm } from '@/components/vConfirm';
import { useUserStore } from '@/store/userStore';

// 导入SVG图标
import playIcon from '@/assets/images/icon-model-play.svg';
import downloadIcon from '@/assets/images/icon-model-download.svg';
import starIcon from '@/assets/images/icon-model-star.svg';
import likeIcon from '@/assets/images/icon-model-like.svg';
import copyIcon from '@/assets/images/icon-model-copy.svg';
import reviewState1 from '@/assets/images/review_state1.svg';
import reviewState2 from '@/assets/images/review_state2.svg';
import backIcon from '@/assets/images/arrow-back-ios-rounded.svg';
import riShareLine from '@/assets/images/ri--share-line.svg';
import symbolsDelete from '@/assets/images/material-symbols--delete-outline-rounded.svg';
import { Button } from '@/components/ui/button';

// 复用的统计项组件
const StatItem = ({ icon, count, alt }: { icon: any; count?: number; alt: string }) => (
  <div className="bg-slate-800 rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px]">
    <Image src={icon} alt={alt} width={18} height={18} />
    <span className="text-xs">{count?.toLocaleString() || '0'}</span>
  </div>
);

// 表格行组件
const TableRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex w-full">
    <div className="w-[160px] bg-[#FFF]/20 p-4 border-b border-[rgba(78,78,78,0.50)] whitespace-nowrap">
      {label}
    </div>
    <div className="flex-1 p-4 border-b border-[rgba(78,78,78,0.50)] flex items-center">
      {children}
    </div>
  </div>
);

// 标签组件
const Tag = ({
  onClick,
  children,
  active = false,
}: {
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
}) => (
  <div
    className={`px-2 py-0.5 text-xs rounded cursor-pointer hover:scale-105 transition-colors text-[#F9FAFB] ${
      active ? 'bg-[#c60003] hover:bg-[#c60003]' : 'bg-[#c60003] hover:bg-[#c60003]'
    }`}
    onClick={onClick}
  >
    {children}
  </div>
);

interface ModelVersion {
  id: string;
  name: string;
  description: string;
  cover_urls: string[];
  created_at: string;
  updated_at: string;
  version: string;
  sign: string;
  file_name: string;
  file_size: number;
  base_model: string;
  intro: string;
  review_state?: number;
  review_result?: string;
  review_at?: string;
  user_name?: string;
  user_avatar?: string;
  parent_id?: number;
  original_user_name?: string;
  original_user_avatar?: string;
  public?: boolean;
  counter: {
    liked_count: number;
    forked_count: number;
    downloaded_count: number;
    used_count?: number;
  };
  liked: boolean;
  forked: boolean;
}

interface Model {
  id: string;
  name: string;
  description: string;
  type: string;
  versions: ModelVersion[];
  tags?: string[];
  user_id?: string;
  counter: {
    liked_count: number;
    forked_count: number;
    downloaded_count: number;
    used_count?: number;
  };
  created_at: string;
  updated_at: string;
}

interface PageProps {
  params: Promise<{ id: string; type: string }>;
}

// 创建一个通用的API请求处理函数
const safeApiCall = async <T,>(
  apiCall: () => Promise<T>,
  errorHandler: (error: any) => void
): Promise<T | null> => {
  try {
    return await apiCall();
  } catch (error) {
    errorHandler(error);
    return null;
  }
};

export default function ModelDetailPage({ params }: PageProps) {
  const { toast } = useToast();
  const resolvedParams = React.use(params);
  const { type, id } = resolvedParams;
  const [model, setModel] = useState<Model | null>(null);
  const [currentVersion, setCurrentVersion] = useState<ModelVersion | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('');
  const [showAllTags, setShowAllTags] = useState(false);
  const [showAllVersions, setShowAllVersions] = useState(false);
  const [visibleVersions, setVisibleVersions] = useState<ModelVersion[]>([]);
  const { fetchDictData, dictData } = useUserStore();

  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams?.get('type');

  // 通用错误提示
  const showErrorToast = useCallback(
    (message: string) => {
      toast({
        title: '操作失败',
        description: message,
        className: 'bg-red-500/60 text-white border-red-600',
        duration: 3000,
      });
    },
    [toast]
  );

  // 成功提示
  const showSuccessToast = useCallback(
    (message: string) => {
      toast({
        variant: 'default',
        title: message,
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 3000,
      });
    },
    [toast]
  );

  const fetchModelDetail = useCallback(async () => {
    setLoading(true);
    const source = type === 'my' ? 'my' : 'publicity';

    const result = await safeApiCall(
      () => clientFetch(`/x/v1/bizy_models/${id}/detail?source=${source}`),
      error => {
        console.error('获取模型详情失败:', error);
        // showErrorToast('获取模型详情失败，请稍后重试');
      }
    );

    if (result?.data) {
      const modelData = result.data;

      setModel(modelData);

      if (modelData.versions?.length > 0) {
        setCurrentVersion(modelData.versions[0]);
        setActiveTab(modelData.versions[0].id);
        setVisibleVersions(modelData.versions.slice(0, 5));
      }
    }

    setLoading(false);
  }, [id, type, showErrorToast]);

  // 获取字典数据
  const getDictData = async () => {
    await fetchDictData();
  };

  useEffect(() => {
    fetchModelDetail();
    getDictData(); // 获取字典数据
  }, [fetchModelDetail]);

  const handleTabChange = (versionId: string) => {
    const version = model?.versions?.find(v => v.id === versionId);
    if (version) {
      setCurrentVersion(version);
      setActiveTab(versionId);
    }
  };

  // 更新模型的总fork计数
  const updateModelForkCount = () => {
    if (!model?.versions || !currentVersion) return;

    const newTotal = model.versions.reduce((sum, version) => {
      const forked_count = version.counter.forked_count || 0;
      if (version.id === currentVersion.id) {
        return sum + (currentVersion.forked ? forked_count - 1 : forked_count + 1);
      }
      return sum + forked_count;
    }, 0);

    setModel(prev =>
      prev
        ? {
            ...prev,
            counter: {
              ...prev.counter,
              forked_count: newTotal,
            },
          }
        : null
    );
  };

  const handleFork = async () => {
    if (!currentVersion) return;

    const endpoint = `/bizy_models/versions/${currentVersion.id}/fork`;
    const method = currentVersion.forked ? 'DELETE' : 'POST';

    const result = await clientFetch(`/x/v1${endpoint}`, {
      method,
    });
    if (result && result.code === 20000) {
      // 更新当前版本状态
      setCurrentVersion(prev =>
        prev
          ? {
              ...prev,
              forked: !prev.forked,
              counter: {
                ...prev.counter,
                forked_count: prev.forked
                  ? prev.counter.forked_count - 1
                  : prev.counter.forked_count + 1,
              },
            }
          : null
      );

      // 更新整体模型的计数
      updateModelForkCount();
    }
  };

  const handleDownload = async () => {
    if (!currentVersion || downloading) return;
    setDownloading(true);

    const sign = currentVersion.sign;
    const model_version_id = currentVersion.id;

    const result = await safeApiCall(
      () =>
        clientFetch(`/x/v1/files/temp-download/${sign}?version_id=${model_version_id}`, {
          method: 'GET',
        }),
      error => {
        console.error('下载失败:', error);
        // showErrorToast('获取下载链接失败，请稍后重试');
        setDownloading(false);
      }
    );

    if (result?.data?.url) {
      const downloadUrl = result.data.url.replace(
        'http://bizyair-prod.oss-cn-shanghai.aliyuncs.com',
        'https://storage.bizyair.cn'
      );
      window.open(downloadUrl, '_blank');
      setDownloading(false);
      // await fetch(downloadUrl)
      //     .then((response: any) => {
      //         if (!response.ok) {
      //             throw new Error('下载失败');
      //         }
      //         return response.blob();
      //     })
      //     .then(blob => {
      //         const url = window.URL.createObjectURL(blob);
      //         const link = document.createElement('a');
      //         link.href = url;
      //         link.download = currentVersion?.file_name || 'download';
      //         document.body.appendChild(link);
      //         link.click();
      //         window.URL.revokeObjectURL(url);
      //         document.body.removeChild(link);
      //         setDownloading(false);
      //     })
      //     .catch(error => {
      //         console.error('下载失败:', error);
      //         showErrorToast("下载失败，请稍后重试");
      //         setDownloading(false);
      //     });
    } else {
      setDownloading(false);
    }
  };

  const handleCopy = (text: string) => {
    if (!navigator.clipboard) {
      showErrorToast('浏览器不支持自动复制');
      return;
    }

    navigator.clipboard
      .writeText(text)
      .then(() => showSuccessToast('复制成功'))
      .catch(error => {
        console.error('复制失败:', error);
        showErrorToast('复制失败');
      });
  };

  const handleShowAllTags = () => setShowAllTags(true);

  const handleTagClick = (tagId: string) => {
    console.log('Tag clicked:', tagId);
    // 可以实现标签点击后的导航或筛选逻辑
  };

  const formatSize = (size?: number) => {
    if (!size) return '0 KB';
    const kb = size / 1024;
    if (kb < 1024) return `${kb.toFixed(2)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(2)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  const sliceString = (str?: string, len: number = 20) => {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '...' : str;
  };

  const tagname = (tagId: string) => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    return tag?.label || tagId;
  };

  const handleShowAllVersions = () => {
    if (model?.versions) {
      setVisibleVersions(model.versions);
      setShowAllVersions(true);
    }
  };

  const handleCollapse = () => {
    if (model?.versions) {
      setVisibleVersions(model.versions.slice(0, 5));
      setShowAllVersions(false);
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
      const text = `快来看看 【${currentVersion?.user_name}】 的 BizyAir 精彩${model?.type === 'Workflow' ? '工作流' : '模型'}吧 【${location.origin}/community/models/${type}/${id}?share_code=${res.data.code}】`;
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
    await clientFetch(`/x/v1/bizy_models/versions/${currentVersion.id}/like`, {
      method: 'POST',
      body: {
        model_version_id: currentVersion.id,
      },
    });
    // await like_model(currentVersion.id)
    const delta = currentVersion.liked ? -1 : 1;

    if (currentVersion.counter) {
      currentVersion.counter.liked_count = Math.max(
        0,
        (currentVersion.counter.liked_count || 0) + delta
      );
      setCurrentVersion(prev =>
        prev
          ? {
              ...prev,
              liked: !prev.liked,
            }
          : null
      );
    }

    if (model?.counter) {
      if (model.versions?.length === 1) {
        model.counter.liked_count = currentVersion.counter?.liked_count || 0;
      } else {
        model.counter.liked_count =
          model.versions?.reduce((sum, version) => {
            return sum + (version.counter?.liked_count || 0);
          }, 0) || 0;
      }
    }
  };

  const delModel = async () => {
    if (currentVersion?.public) {
      showErrorToast(`该${model?.type === 'Workflow' ? '工作流' : '模型'}已发布为公开，无法删除`);
      return;
    }
    const res = await vConfirm('确定要删除该模型吗？', {
      confirmText: '删除',
      cancelText: '再想想',
    });
    if (!res) {
      return;
    }

    await clientFetch(`/x/v1/bizy_models/${id}`, {
      method: 'DELETE',
    });
    showSuccessToast('删除成功');

    const userId = useUserStore.getState().metadata?.id;
    setTimeout(() => {
      router.push(`/pc/userspace/${userId}`);
    }, 1000);
  };

  if (loading)
    return (
      <div className="w-full h-full flex items-center justify-center flex-col">
        <span className="text-white w-full text-center mt-48">加载中...</span>
      </div>
    );
  if (!model)
    return (
      <div className="w-full h-full flex items-center justify-center flex-col">
        <span className="text-white w-full text-center mt-48">模型不存在</span>
        <Button
          variant="outline"
          onClick={() => router.push('/community/models')}
          className="mt-4 text-white"
        >
          返回列表
        </Button>
      </div>
    );

  return (
    <>
      {/* <HomeHead /> */}
      <div className="flex  w-full">
        <main className="flex-1 px-4 py-8 box-border w-full">
          {/* 标题和基本信息 */}
          <header className="mb-6 w-full">
            {/* 标题和统计信息 */}
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-lg font-semibold flex items-center">
                <span
                  onClick={() => {
                    if (window.history.length > 1) {
                      router.back();
                      return;
                    }
                    router.push('/community/models');
                  }}
                >
                  <Image src={backIcon} alt="" width={20} height={20} />
                </span>
                {sliceString(model.name, 60)}
              </h1>
            </div>
            <div className="text-xs text-slate-500 mt-1 w-56">
              <span>创建: {currentVersion?.created_at}</span>
              <span className="ml-5">更新: {currentVersion?.updated_at}</span>
            </div>
            <div className="flex gap-2 mt-4">
              {/* 标签展示 */}
              {model.tags && model.tags.length > 0 && (
                <div className="flex-1 flex flex-wrap gap-2 mb-2">
                  {model.tags.slice(0, 6).map(tagId => (
                    <Tag key={tagId} onClick={() => handleTagClick(tagId)}>
                      {tagname(tagId)}
                    </Tag>
                  ))}

                  {model.tags.length > 6 && !showAllTags && (
                    <div
                      className="px-2 py-0.5 text-xs bg-[rgb(105,109,118)]/80 text-white rounded cursor-pointer hover:bg-[#5B21B6] hover:scale-105 transition-colors"
                      onClick={handleShowAllTags}
                    >
                      +{model.tags.length - 6}
                    </div>
                  )}

                  {showAllTags &&
                    model.tags.slice(6).map(tagId => (
                      <Tag key={tagId} onClick={() => handleTagClick(tagId)}>
                        {tagname(tagId)}
                      </Tag>
                    ))}
                </div>
              )}
            </div>
            {/* 版本选择 */}
            <div className="border-b border-slate-700 w-full">
              <div className="flex items-center">
                <div className="flex-1 flex items-center justify-between w-full">
                  <div className="flex justify-start">
                    <div className="scrollbar-thin overflow-x-auto">
                      <ul className="flex gap-4">
                        {visibleVersions.map(version => (
                          <li
                            key={version.id}
                            onClick={() => handleTabChange(version.id)}
                            className={`cursor-pointer text-lg border-b px-2 py-1 whitespace-nowrap ${activeTab === version.id ? 'text-[#7C3AED] border-[#7C3AED]' : 'border-transparent'}`}
                          >
                            {version.version}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {model.versions && model.versions.length > 5 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={showAllVersions ? handleCollapse : handleShowAllVersions}
                        className="text-xs bg-slate-800 hover:bg-slate-700 ml-1"
                      >
                        {showAllVersions ? '收起' : `更多版本 (${model.versions.length - 5}+)`}
                      </Button>
                    )}
                  </div>

                  <div className="flex gap-4 pl-8">
                    {type !== 'my' ? (
                      <>
                        <VTooltip content="分享">
                          <div
                            onClick={() => handleShare()}
                            className="cursor-pointer px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700"
                          >
                            <Image src={riShareLine} alt="分享" width={20} height={20} />
                          </div>
                        </VTooltip>
                        <VTooltip content="点赞">
                          <div
                            onClick={() => handleLike()}
                            className={`cursor-pointer px-4 py-1.5 rounded ${currentVersion?.liked ? 'bg-[#7C3AED] hover:bg-[#7C3AED]/80' : 'bg-slate-800 hover:bg-slate-700'}`}
                          >
                            <Image src={likeIcon} alt="点赞" width={20} height={20} />
                          </div>
                        </VTooltip>
                      </>
                    ) : mode === 'my' ? (
                      <>
                        <VTooltip content="删除">
                          <div
                            onClick={() => delModel()}
                            className="cursor-pointer px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700"
                          >
                            <Image src={symbolsDelete} alt="删除" width={20} height={20} />
                          </div>
                        </VTooltip>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* 主内容区域 */}
          <div className="flex flex-col md:flex-row gap-8 mx-auto max-w-[1000px]  ">
            {/* 左侧图片和介绍区域 */}
            <section className="md:w-[65%]">
              {currentVersion?.cover_urls?.[0] &&
                (() => {
                  const mediaUrl = currentVersion.cover_urls[0];
                  const isVideo = /\.(mp4|webm|ogg|mov|avi|mkv)(\?.*)?$/i.test(mediaUrl);

                  return isVideo ? (
                    <video
                      src={mediaUrl}
                      width={620}
                      height={512}
                      className="object-cover rounded-lg mb-4"
                      controls
                      preload="metadata"
                      poster="" // 可以添加视频封面图
                    />
                  ) : (
                    <Image
                      src={mediaUrl}
                      alt={model.name}
                      width={620}
                      height={512}
                      className="object-cover rounded-lg mb-4"
                      unoptimized
                    />
                  );
                })()}
            </section>

            {/* 右侧信息区域 */}
            <aside className="flex flex-col gap-6 md:w-[35%]">
              {currentVersion && (
                <>
                  {/* 用户信息 */}
                  <div className="p-4 rounded-sm flex items-center gap-3 bg-slate-800">
                    <div className="w-12 h-12 rounded-full bg-gray-600 overflow-hidden flex items-center justify-center">
                      {currentVersion.user_avatar ? (
                        <Image
                          src={currentVersion.user_avatar}
                          alt={currentVersion.user_name || '用户头像'}
                          width={48}
                          height={48}
                          className="object-cover"
                          priority
                          unoptimized
                        />
                      ) : (
                        <span className="text-white text-lg">
                          {currentVersion.user_name?.slice(0, 2) || '用户'}
                        </span>
                      )}
                    </div>
                    <div>{currentVersion.user_name}</div>
                  </div>

                  {/* 操作按钮 */}
                  {type !== 'my' && (
                    <div className="flex gap-2">
                      <Button
                        className={`flex-1 text-white rounded-full ${
                          currentVersion.forked
                            ? 'bg-[#6D28D9] hover:bg-[#6D28D9]/80'
                            : 'bg-slate-800 hover:bg-slate-800/60'
                        }`}
                        onClick={handleFork}
                      >
                        <Image
                          src={starIcon}
                          alt="Fork Icon"
                          width={20}
                          height={20}
                          className="mr-1"
                        />
                        {currentVersion.forked ? '取消收藏' : '收藏'}
                      </Button>
                      {model.type === 'Workflow' && (
                        <Button
                          className="flex-1 text-white rounded-full bg-slate-800 hover:bg-slate-800/60"
                          onClick={handleDownload}
                          disabled={downloading}
                        >
                          <Image
                            src={downloadIcon}
                            alt="Download Icon"
                            width={20}
                            height={20}
                            className="mr-1"
                          />
                          {downloading
                            ? '下载中...'
                            : `下载(${formatSize(currentVersion.file_size)})`}
                        </Button>
                      )}
                    </div>
                  )}
                  {/* 模型属性表格 */}
                  <div className="bg-slate-800 rounded-md p-4">
                    <div className="rounded-md border border-[rgba(78,78,78,0.50)] text-[#F9FAFB] text-sm">
                      <TableRow label="类型">
                        <span className={`${model.type} inline-flex px-2.5 py-0.5 rounded-full`}>
                          {model.type}
                        </span>
                      </TableRow>

                      <TableRow label="基础模型">{currentVersion.base_model}</TableRow>

                      <TableRow label="发布时间">{currentVersion.created_at}</TableRow>
                      {(model?.type === 'LoRA' || model?.type === 'Checkpoint') && (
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
                              <Image src={reviewState1} alt="审查结果" width={20} height={20} />
                            ) : (
                              <Image src={reviewState2} alt="审查结果" width={20} height={20} />
                            )}
                          </VTooltip>
                          {currentVersion?.review_state === 1 ? (
                            <div className="flex items-center gap-1">
                              <span className="text-green-500">已验证</span>
                              <span className="text-gray-500">
                                {currentVersion?.review_at
                                  ? currentVersion.review_at.replace(/-/g, '')
                                  : ''}
                              </span>
                            </div>
                          ) : (
                            <span className="text-red-500">未验证</span>
                          )}
                        </TableRow>
                      )}
                      <TableRow label="文件签名">
                        <span>
                          {currentVersion.sign ? sliceString(currentVersion.sign, 15) : ''}
                        </span>
                        {currentVersion.sign && (
                          <Image
                            src={copyIcon}
                            alt="Copy Icon"
                            width={20}
                            height={20}
                            className="cursor-pointer hover:opacity-80 ml-2"
                            onClick={() => handleCopy(currentVersion.sign || '')}
                          />
                        )}
                      </TableRow>

                      <TableRow label="统计">
                        {model.type !== 'Workflow' ? (
                          <StatItem
                            icon={playIcon}
                            count={model.counter?.used_count}
                            alt="Play Count"
                          />
                        ) : (
                          <StatItem
                            icon={downloadIcon}
                            count={model.counter?.downloaded_count}
                            alt="Download Count"
                          />
                        )}
                        <StatItem
                          icon={starIcon}
                          count={model.counter?.forked_count}
                          alt="Fork Count"
                        />
                        <StatItem
                          icon={likeIcon}
                          count={model.counter?.liked_count}
                          alt="Like Count"
                        />
                      </TableRow>
                    </div>
                  </div>

                  {/* 文件信息 */}
                  <div className="bg-slate-800 rounded-md p-4">
                    <div className="rounded-md border border-[#4e4e4e]">
                      <div className="bg-[#FFF]/20 rounded-t-md h-11 px-3 flex items-center">
                        文件
                      </div>
                      <div className="p-3 flex items-center text-[#F9FAFB] text-xs">
                        <span className="flex-1">
                          {currentVersion.file_name
                            ? sliceString(currentVersion.file_name, 20)
                            : ''}{' '}
                          ({formatSize(currentVersion.file_size)})
                        </span>
                        {model.type === 'Workflow' && (
                          <Image
                            src={downloadIcon}
                            alt="Download Icon"
                            width={20}
                            height={20}
                            className="cursor-pointer hover:opacity-80"
                            onClick={handleDownload}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </aside>

            {currentVersion?.intro && (
              <div className="prose prose-invert max-w-none">
                <ReactMarkdown rehypePlugins={[rehypeRaw]}>{currentVersion.intro}</ReactMarkdown>
              </div>
            )}
          </div>
        </main>
      </div>
      {/* <HomeFoot className="mt-0" /> */}

      <style jsx>{`
        .Checkpoint {
          background: rgba(109, 40, 217, 0.4);
        }
        .LoRA {
          background: rgba(244, 63, 94, 0.4);
        }
        .Controlnet {
          background: rgba(255, 255, 255, 0.4);
        }
        .VAE {
          background: rgba(234, 179, 8, 0.4);
        }
        .Upscaler {
          background: rgba(69, 244, 63, 0.4);
        }
        .Embeddings {
          background: rgba(0, 26, 255, 0.4);
        }
        .Workflow {
          background: rgba(0, 178, 255, 0.4);
        }
      `}</style>
    </>
  );
}
