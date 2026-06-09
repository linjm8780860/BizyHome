'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import Image from 'next/image';
// import HomeFoot from "@/components/pc/models/homeFoot";
import React from 'react';
// import ReactMarkdown from 'react-markdown';
// import rehypeRaw from 'rehype-raw';
// import remarkGfm from 'remark-gfm';
import { useToast } from '@/components/ui/use-toast';
import VTooltip from '@/components/pc/models/vTooltip';
import { vConfirm } from '@/components/vConfirm';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { useUiStore } from '@/store/uiStore';
import { toComfyui, isLoginPermit } from '@/utils/utils';

// 导入SVG图标
import playIcon from '@/assets/images/icon-model-play.svg';
import downloadIcon from '@/assets/images/icon-model-download.svg';
import starIcon from '@/assets/images/icon-model-star.svg';
import likeIcon from '@/assets/images/icon-model-like.svg';
import copyIcon from '@/assets/images/icon-model-copy.svg';
import reviewState1 from '@/assets/images/review_state1.svg';
import reviewState2 from '@/assets/images/review_state2.svg';
import riShareLine from '@/assets/images/ri--share-line.svg';
import loadWorkflow from '@/assets/images/load-workflow.svg';
import symbolsDelete from '@/assets/images/material-symbols--delete-outline-rounded.svg';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCoinAmount } from '@/lib/utils';
import { Pencil } from 'lucide-react';
import Cookies from 'js-cookie';
import MarkdownEditor from '@/components/common/markdown/Index';
// import { useLocalFile } from '@/store/loadingWorkflow';
import UserInfoCard from '@/components/common/UserInfoCard';
import ReturnImagesSection from '@/components/community/ReturnImagesSection';
import ScrollToReturnImages from '@/components/community/ScrollToReturnImages';
import CreationDetail from '@/components/creations/CreationDetail';
import MediaSwiper from '@/components/community/MediaSwiper';
import { useSearchParams } from 'next/navigation';
import type { Model, ModelDetailError, ModelVersion } from './types';

export type { Model, ModelVersion };

// 复用的统计项组件
const StatItem = ({ icon, count, alt }: { icon: any; count?: number; alt: string }) => (
  <div className="bg-slate-800 rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px]">
    <Image src={icon} alt={alt} width={12} height={12} />
    <span className="text-xs">{formatCoinAmount(count as number) || '0'}</span>
  </div>
);

// 表格行组件
const TableRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex w-full">
    <div className="w-[100px]  p-4 whitespace-nowrap text-slate-500">{label}</div>
    <div className="flex-1 p-4 flex items-center overflow-auto">{children}</div>
  </div>
);

// 标签组件
const Tag = ({
  onClick,
  children,
  className,
  active = false,
}: {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  active?: boolean;
}) => (
  <div
    className={`px-2 py-0.5 text-xs rounded cursor-pointer hover:scale-105 transition-colors text-[#F9FAFB] ${
      active ? 'bg-[#c60003] hover:bg-[#c60003]' : 'bg-[#c60003] hover:bg-[#c60003]'
    } ${className}`}
    onClick={onClick}
  >
    {children}
  </div>
);

interface PageProps {
  params: { id: string; type: string };
  initialModel: Model | null;
  initialVersionId?: string;
  initialError?: ModelDetailError;
  children?: React.ReactNode;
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

export default function ModelDetailClient({
  params,
  initialModel,
  initialVersionId,
  initialError,
  children,
}: PageProps) {
  const { toast } = useToast();
  const { type, id } = params;
  const searchParams = useSearchParams();
  const creationId = searchParams.get('creationId');
  const selectedInitialVersion = useMemo(() => {
    if (!initialModel?.versions?.length) return null;
    return (
      initialModel.versions.find(version => String(version.id) === initialVersionId) ||
      initialModel.versions[0]
    );
  }, [initialModel, initialVersionId]);
  const [model, setModel] = useState<Model | null>(initialModel);
  const [currentVersion, setCurrentVersion] = useState<ModelVersion | null>(selectedInitialVersion);
  const [loading, setLoading] = useState(!initialModel && !initialError);
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(
    selectedInitialVersion ? String(selectedInitialVersion.id) : ''
  );
  const [showAllTags, setShowAllTags] = useState(false);
  const [showMoreButton, setShowMoreButton] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { fetchDictData, dictData } = useUserStore();
  const openLoginDialog = useUiStore(state => state.openLoginDialog);
  const isFromMyFork = (currentVersion?.parent_id ?? 0) > 0;
  const [isForked, setIsForked] = useState(false);

  const errorTitle =
    initialError?.status === 401
      ? '请先登录'
      : initialError?.status === 403 || initialError?.code === 1038
        ? '暂无访问权限'
        : '模型不存在';
  const errorDescription =
    initialError?.status === 401
      ? '登录后可以查看你有权限访问的私有模型。'
      : initialError?.status === 403 || initialError?.code === 1038
        ? '该模型未公开，或当前账号没有访问权限。'
        : initialError?.message || '模型不存在或已被删除。';

  // 兼容旧的 #vId 链接，并迁移到 SSR 可读取的 ?vId。
  useEffect(() => {
    const hashVId = window.location.hash.match(/vId=([^&]*)/)?.[1];
    if (!hashVId || searchParams.get('vId')) return;

    const url = new URL(window.location.href);
    url.searchParams.set('vId', hashVId);
    url.hash = '';
    router.replace(`${url.pathname}${url.search}`);
  }, [router, searchParams]);

  useEffect(() => {
    // 在"我的收藏"界面下，如果 currentVersion.forked 明确为 false，则设置为 false
    // 否则保持为 true（因为URL参数表明这是forked状态）
    if (isFromMyFork) {
      setIsForked(currentVersion?.forked !== false);
    } else {
      // 在普通界面下，依赖 currentVersion.forked
      setIsForked(currentVersion?.forked === true);
    }
  }, [currentVersion?.forked, isFromMyFork]);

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
    // 与服务端 getSource 保持一致：优先读 query.source，兼容旧 query.type；
    // 路由 [type] 为 'my' 时默认 'my'，否则 'publicity'。
    const searchSource = searchParams.get('source') ?? searchParams.get('type') ?? undefined;
    const source =
      searchSource === 'my_fork' ? 'my_fork' : type === 'my' ? searchSource || 'my' : 'publicity';

    const result = await safeApiCall(
      () => clientFetch(`/x/v1/bizy_models/${id}/detail?source=${encodeURIComponent(source)}`),
      error => {
        console.error('获取模型详情失败:', error);
        // showErrorToast('获取模型详情失败，请稍后重试');
      }
    );

    if (result?.data) {
      const modelData = result.data;

      setModel(modelData);

      if (modelData.versions?.length > 0) {
        // 根据 query 中的 vId 选择版本，保证服务端和客户端选择一致。
        const queryVId = searchParams.get('vId');

        let selectedVersion = modelData.versions[0];
        if (queryVId) {
          const foundVersion = modelData.versions.find((v: any) => String(v.id) === queryVId);
          if (foundVersion) {
            selectedVersion = foundVersion;
          }
        }

        setCurrentVersion(selectedVersion);
        setActiveTab(String(selectedVersion.id));

        // 如果有多个版本，同步 query 到 URL
        if (modelData.versions.length > 1 && typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          if (url.searchParams.get('vId') !== String(selectedVersion.id)) {
            url.searchParams.set('vId', String(selectedVersion.id));
            router.replace(`${url.pathname}${url.search}`);
          }
        }
      }
    }

    setLoading(false);
  }, [id, type, router, searchParams]);

  // 检查容器高度的函数
  const checkContainerHeight = useCallback(() => {
    if (!tabsContainerRef.current || !model?.versions) return;

    const container = tabsContainerRef.current;
    const containerHeight = container.scrollHeight;

    // 如果容器内容高度超过一行高度（大约40px），则显示更多按钮
    const singleLineHeight = 40;
    const needsMoreButton = containerHeight > singleLineHeight;
    setShowMoreButton(needsMoreButton);
  }, [model?.versions]);

  useEffect(() => {
    if (!initialModel && !initialError) {
      fetchModelDetail();
    }
    if (initialModel) {
      fetchDictData(); // 获取字典数据
    }
  }, [fetchDictData, fetchModelDetail, initialError, initialModel]);

  // 监听容器高度变化
  useEffect(() => {
    if (model?.versions) {
      // 延迟检查，确保DOM已渲染
      setTimeout(() => {
        checkContainerHeight();
      }, 100);
    }

    // 使用 ResizeObserver 监听容器大小变化
    const resizeObserver = new ResizeObserver(() => {
      checkContainerHeight();
    });

    if (tabsContainerRef.current) {
      resizeObserver.observe(tabsContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [checkContainerHeight, model?.versions]);

  const handleTabChange = (versionId: string) => {
    const version = model?.versions?.find(v => String(v.id) === versionId);
    if (version) {
      setCurrentVersion(version);
      setActiveTab(versionId);

      // 如果有多个版本，更新 URL query，便于服务端 SSR 当前版本。
      if (model && (model.versions?.length || 0) > 1) {
        const params = new URLSearchParams(searchParams.toString());
        params.set('vId', versionId);
        router.replace(`?${params.toString()}`, { scroll: false });
      }
    }
  };

  // 更新模型的总fork计数
  const updateModelForkCount = () => {
    if (!model?.versions || !currentVersion) return;

    const newTotal = model.versions.reduce((sum, version) => {
      if (version.id === currentVersion.id) {
        return (
          sum + (isForked ? version.counter.forked_count - 1 : version.counter.forked_count + 1)
        );
      }
      return sum + version.counter.forked_count;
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
    const method = isForked ? 'DELETE' : 'POST';

    const result = await clientFetch(`/x/v1${endpoint}`, {
      method,
      body: { model_version_id: currentVersion.id },
    });

    if (result && result.code === 20000) {
      // 更新当前版本状态
      setCurrentVersion(prev =>
        prev
          ? {
              ...prev,
              forked: !isForked,
              counter: {
                ...prev.counter,
                forked_count: isForked
                  ? prev.counter.forked_count - 1
                  : prev.counter.forked_count + 1,
              },
            }
          : null
      );

      // 更新整体模型的计数
      updateModelForkCount();

      // 在"我的收藏"界面下取消收藏成功后，显示提示并跳转
      if (isFromMyFork && isForked) {
        toast({
          variant: 'default',
          title: '取消收藏成功',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 3000,
        });
        const userId = useUserStore.getState().metadata?.id;
        // 延迟跳转，让用户看到成功提示
        setTimeout(() => {
          router.push(`/pc/userspace/${userId}`);
        }, 1500);
      }
    }
  };

  const handleDownload = async () => {
    if (!currentVersion || downloading) return;
    setDownloading(true);
    const model_version_id = currentVersion.id;
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/BizyModelVersion/${model_version_id}?token=${Cookies.get('auth_token')}`,
      '_blank'
    );
    setDownloading(false);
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
    // 可以实现标签点击后的导航或筛选逻辑
    console.log(tagId);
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

  const handleToggleExpansion = () => {
    setIsExpanded(!isExpanded);
  };

  // const handleNavigateToUserSpace = useCallback(() => {
  //   if (model?.user_id) {
  //     window.open(`/user/${model.user_id}`, '_blank');
  //   }
  // }, [model?.user_id]);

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
      const shareUrl = new URL(`/community/models/${type}/${id}`, location.origin);
      shareUrl.searchParams.set('share_code', res.data.code);
      if (currentVersion?.id) {
        shareUrl.searchParams.set('vId', String(currentVersion.id));
      }
      const text = `快来看看 【${currentVersion?.user_name}】 的 BizyAir 精彩${model?.type === 'Workflow' ? '工作流' : '模型'}吧 【${shareUrl.toString()}】`;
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
    // 发送刷新消息

    setTimeout(() => {
      window.opener?.postMessage(
        {
          type: 'reload',
          targetPages: ['my', 'my_fork'], // 只重新加载"我的"相关页面
        },
        '*'
      );
      const userId = useUserStore.getState().metadata?.id;
      if (!window.opener) {
        router.push(`/pc/userspace/${userId}`);
        return;
      }
      window.close();
      setTimeout(() => {
        router.push(`/pc/userspace/${userId}`);
      }, 500);
    }, 2500);
  };
  const loadModel = async () => {
    if (!currentVersion || !currentVersion.sign) {
      console.error('模型未签名，无法使用');
      return;
    }
    const resDraft = await clientFetch('/x/v1/comfy/draft', {
      method: 'POST',
      body: {
        name: model?.name,
        create_mode: 'COMMUNITY', // 创建模式：LOCAL 本地上传，使用前端给的content_key；BLANK 创建空的，content_key=固定空工作流；DEFAULT 创建默认的，content_key=固定默认工作流；COMMUNITY 社区，需要查bizyModelVersion
        bizy_model_version_id: currentVersion.id,
        type: 2,
      },
    });
    await toComfyui(`/comfy-ui?id=${resDraft.data.id}&load=local`, {
      method: 'push',
      router,
    });
  };

  const handleEditWorkflow = async () => {
    if (!currentVersion) return;
    if (model?.type === 'Workflow') {
      if (currentVersion.edit_draft_id) {
        const restore = await vConfirm('您有未发布的画布，是否帮您恢复？', {
          confirmText: '恢复',
          cancelText: '新建草稿',
          isClickMode: false,
        });
        if (restore === undefined) {
          return;
        }
        if (restore) {
          await toComfyui(
            `/comfy-ui?id=${currentVersion.edit_draft_id}&editType=workflow&modelId=${id}&load=local`,
            {
              method: 'push',
              router,
            }
          );
          return;
        }
      }
      const resDraft = await clientFetch('/x/v1/comfy/draft', {
        method: 'POST',
        body: {
          name: model?.name,
          create_mode: 'COMMUNITY',
          bizy_model_version_id: currentVersion.id,
          type: 1,
        },
      });
      if (resDraft.data && resDraft.data.id) {
        await toComfyui(
          `/comfy-ui?id=${resDraft.data.id}&editType=workflow&modelId=${id}&load=local`,
          { method: 'push', router }
        );
      }
    } else {
      router.push(`/publish?id=${id}&isModel=true&isEdit=true`);
    }
  };

  const tagClassName = (tagId: string) => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    if (tag && tag.class) {
      return tag.class;
    }
  };

  if (loading)
    return (
      <div className="w-full h-screen flex items-center justify-center flex-col">
        <span className="text-white w-full text-center">加载中...</span>
      </div>
    );
  if (!model)
    return (
      <div className="w-full h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-lg border border-slate-800 bg-slate-900/70 p-8 text-center shadow-xl">
          <h1 className="text-xl font-semibold text-white">{errorTitle}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">{errorDescription}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.push('/community/models')}
              className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800"
            >
              返回社区
            </Button>
            {initialError?.status === 401 && (
              <Button
                onClick={openLoginDialog}
                className="bg-[#6D28D9] text-white hover:bg-[#6D28D9]/80"
              >
                登录
              </Button>
            )}
          </div>
        </div>
      </div>
    );

  return (
    <div className="w-full h-full relative overflow-hidden">
      <div
        ref={mainScrollRef}
        className="w-full h-full overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none]  [-webkit-scrollbar]:hidden"
      >
        <div className="flex w-full box-border">
          <main className="flex-1 px-6 py-5 mx-auto max-w-[1450px] w-full">
            {/* 标题和基本信息 */}
            <header className="mb-6">
              {/* 标题和统计信息 */}
              <div className="flex items-center gap-2 mb-2">
                <VTooltip content={model.name} disabled={!model.name || model.name.length <= 60}>
                  <h1 className="text-lg font-semibold cursor-default inline-block max-w-full">
                    {sliceString(model.name, 60)}
                  </h1>
                </VTooltip>

                <div className="flex gap-2">
                  {model.type !== 'Workflow' ? (
                    <StatItem icon={playIcon} count={model.counter?.used_count} alt="Play Count" />
                  ) : (
                    <StatItem
                      icon={downloadIcon}
                      count={model.counter?.downloaded_count}
                      alt="Download Count"
                    />
                  )}
                  <StatItem icon={starIcon} count={model.counter?.forked_count} alt="Fork Count" />
                  <StatItem icon={likeIcon} count={model.counter?.liked_count} alt="Like Count" />
                </div>
              </div>
              <div className="gap-2">
                <div className="text-xs text-slate-500 mt-1 w-60 mb-3">
                  <span>
                    {model.versions && model.versions[0]?.parent_id ? '收藏' : '创建'}:{' '}
                    {currentVersion?.created_at}
                  </span>
                  <span className="ml-5">更新: {currentVersion?.updated_at}</span>
                </div>
                {model.type === 'Workflow' &&
                  model.versions.filter((version: any) => version.draft_id).length > 0 && (
                    <VTooltip content="可在线运行">
                      <span className="text-xs text-white bg-[#7C3AED] px-1 inline-block h-[18px] rounded mr-2 cursor-pointer">
                        ☁️
                      </span>
                    </VTooltip>
                  )}
                {/* 标签展示 */}
                {model.tags && model.tags.length > 0 && (
                  <div className="flex-1 flex flex-wrap gap-2 mb-2">
                    {model.tags.slice(0, 6).map(tagId => (
                      <Tag
                        key={tagId}
                        onClick={() => handleTagClick(tagId)}
                        className={tagClassName(tagId)}
                      >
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
                        <Tag
                          key={tagId}
                          onClick={() => handleTagClick(tagId)}
                          className={tagClassName(tagId)}
                        >
                          {tagname(tagId)}
                        </Tag>
                      ))}
                  </div>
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
                        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                          <TabsList className="bg-transparent border-none p-0 h-auto flex-wrap justify-start gap-1">
                            {model?.versions?.map(version => (
                              <TabsTrigger
                                key={version.id}
                                value={String(version.id)}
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
                          {isExpanded ? '收起' : `更多版本 (${model.versions.length - 5}+)`}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </header>

            {/* 主内容区域 */}
            <div className="flex flex-col md:flex-row justify-between gap-18">
              {/* 左侧图片和介绍区域 */}
              <section className="md:w-[65%] min-w-0">
                <div className="flex flex-col mb-4">
                  {loading ? (
                    <div className="mb-4 animate-pulse bg-slate-800 rounded-lg w-full aspect-[4/3]" />
                  ) : (
                    currentVersion?.cover_urls?.[0] && (
                      <MediaSwiper coverUrls={currentVersion.cover_urls} alt={model.name} />
                    )
                  )}
                </div>

                {currentVersion?.intro && (
                  <div className="prose prose-invert max-w-none [&_a]:text-blue-500 [&_a:hover]:text-blue-400">
                    {String(currentVersion.id) === initialVersionId && children ? (
                      children
                    ) : (
                      <MarkdownEditor
                        previewMode={true}
                        value={currentVersion.intro}
                        onChange={() => {}}
                      />
                    )}
                  </div>
                )}
              </section>

              {/* 右侧信息区域 */}
              <aside className="flex flex-col gap-4 md:w-[30%]">
                {currentVersion && (
                  <>
                    {/* 操作按钮 */}
                    {model.type === 'Workflow' && (
                      <div className="flex gap-2 w-full">
                        <Button
                          onClick={() => loadModel()}
                          variant="outline"
                          className="flex-1 bg-[#6D28D9] hover:bg-[#6D28D9]/80 rounded-md text-white border-[#6D28D9]"
                        >
                          <Image
                            src={loadWorkflow}
                            alt="Download Icon"
                            width={20}
                            height={20}
                            className="mr-1"
                          />
                          运行工作流
                        </Button>
                        {(currentVersion?.ref_bizy_model_id || 0) > 0 && (
                          <Button
                            onClick={() =>
                              window.open(
                                `/community/app/${currentVersion.ref_bizy_model_id}`,
                                '_blank'
                              )
                            }
                            variant="outline"
                            className="flex-1 bg-[#6D28D9] hover:bg-[#6D28D9]/80 rounded-md text-white border-[#6D28D9]"
                          >
                            <Image
                              src={playIcon}
                              alt="Play Icon"
                              width={16}
                              height={16}
                              className="mr-1"
                            />
                            运行AI应用
                          </Button>
                        )}
                      </div>
                    )}
                    <div className="flex gap-2">
                      {model?.source !== 'my' ? (
                        <Button
                          className={`flex-1 text-white rounded-md ${
                            isForked
                              ? 'bg-[#6D28D9] hover:bg-[#6D28D9]/80'
                              : 'bg-slate-900 hover:bg-slate-900/60'
                          }`}
                          onClick={() => isLoginPermit(handleFork)}
                        >
                          <Image
                            src={starIcon}
                            alt="Fork Icon"
                            width={20}
                            height={20}
                            className="mr-1"
                          />
                          {isForked ? '取消收藏' : '收藏'}
                        </Button>
                      ) : (
                        <div className="flex gap-2 flex-1">
                          <VTooltip content="分享">
                            <Button
                              className={`flex-1 text-white rounded-md bg-slate-900 hover:bg-slate-900/60`}
                              onClick={handleShare}
                            >
                              <Image src={riShareLine} alt="分享" width={20} height={20} />
                              分享
                            </Button>
                          </VTooltip>
                        </div>
                      )}
                      {model?.source === 'my' ? (
                        <div className="flex gap-2 flex-1">
                          <VTooltip content="修改">
                            <Button
                              onClick={handleEditWorkflow}
                              className=" flex-1 text-white rounded-md bg-slate-900 hover:bg-slate-900/60"
                            >
                              <Pencil className="w-3.5 h-3.5 mt-1" />
                            </Button>
                          </VTooltip>
                          <VTooltip content="删除">
                            <Button
                              onClick={() => delModel()}
                              className="flex-1 text-white rounded-md bg-slate-900 hover:bg-slate-900/60"
                            >
                              <Image src={symbolsDelete} alt="删除" width={20} height={20} />
                            </Button>
                          </VTooltip>
                        </div>
                      ) : (
                        <>
                          {model?.source !== 'my_fork' && (
                            <div className="flex gap-2 flex-1">
                              <VTooltip content="分享">
                                <Button
                                  className={`flex-1 text-white rounded-md bg-slate-900 hover:bg-slate-900/60`}
                                  onClick={handleShare}
                                >
                                  <Image src={riShareLine} alt="分享" width={20} height={20} />
                                </Button>
                              </VTooltip>
                            </div>
                          )}
                          {model?.source !== 'my_fork' && (
                            <div className="flex gap-2 flex-1">
                              <VTooltip content="点赞">
                                <Button
                                  className={`flex-1 text-white rounded-md  ${currentVersion?.liked ? 'bg-[#7C3AED] hover:bg-[#7C3AED]/80' : 'bg-slate-900 hover:bg-slate-900/60'}`}
                                  onClick={() => isLoginPermit(handleLike)}
                                >
                                  <Image src={likeIcon} alt="点赞" width={20} height={20} />
                                </Button>
                              </VTooltip>
                            </div>
                          )}
                        </>
                      )}
                      {/* {model.type === 'Workflow' && (
                      <Button
                        className="flex-1 text-white rounded-md bg-slate-900 hover:bg-slate-900/60"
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
                    )} */}
                    </div>
                    {/* 用户信息 */}
                    <div className="mb-4">
                      <UserInfoCard
                        userId={
                          (currentVersion.original_user_name
                            ? currentVersion.original_user_id
                            : currentVersion.user_id || model?.user_id) || ''
                        }
                        name={
                          currentVersion.original_user_name || currentVersion.user_name || 'User'
                        }
                        avatar={
                          (currentVersion.original_user_name
                            ? currentVersion.original_user_avatar
                            : currentVersion.user_avatar) || ''
                        }
                        initialFollowed={
                          currentVersion.original_user_name
                            ? currentVersion.original_user_followed
                            : currentVersion.user_followed
                        }
                        avatarSize={48}
                        className="bg-slate-900"
                      />
                    </div>
                    {/* 模型属性表格 */}
                    <div className="bg-slate-900 rounded-md p-4">
                      <div className="rounded-md text-[#F9FAFB] text-sm">
                        <TableRow label="类型">
                          <span className={`${model.type} inline-flex px-2.5 py-0.5 rounded-full`}>
                            {model.type}
                          </span>
                        </TableRow>

                        <TableRow label="基础模型">{currentVersion.base_model}</TableRow>

                        <TableRow
                          label={
                            model.versions && model.versions[0]?.parent_id ? '收藏时间' : '发布时间'
                          }
                        >
                          {currentVersion.created_at}
                        </TableRow>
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
                            {currentVersion.sign}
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
                        {/* <div className="bg-[#FFF]/20 rounded-t-md h-11 px-3 flex items-center">
                        文件
                      </div> */}
                        <div className="p-2 flex items-center text-[#F9FAFB] text-xs">
                          <span className="flex-1 overflow-hidden flex items-center gap-2">
                            <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                              {currentVersion.file_name ? currentVersion.file_name : ''}
                            </span>
                            <span className="text-nowrap">
                              ({formatSize(currentVersion.file_size)})
                            </span>
                          </span>
                          {model.type === 'Workflow' && (
                            <VTooltip content="下载">
                              <span onClick={() => isLoginPermit(handleDownload)}>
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
            {currentVersion && <ReturnImagesSection bizyModelVersionId={currentVersion.id} />}
          </main>
        </div>
      </div>
      <ScrollToReturnImages containerRef={mainScrollRef} />
      {/* Overlay Detail View */}
      {creationId && (
        <div className="fixed inset-0 z-[100] bg-[#020617] animate-in fade-in duration-300">
          <CreationDetail id={Number(creationId)} isModal={true} />
        </div>
      )}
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
        .UNet {
          background: rgba(168, 85, 247, 0.4);
        }
        .CLIP {
          background: rgba(251, 146, 60, 0.4);
        }
        .Upscaler {
          background: rgba(69, 244, 63, 0.4);
        }
        .Detection {
          background: rgba(34, 197, 94, 0.4);
        }
        .Other {
          background: rgba(156, 163, 175, 0.4);
        }
        .Embeddings {
          background: rgba(0, 26, 255, 0.4);
        }
        .Workflow {
          background: rgba(0, 178, 255, 0.4);
        }
        :global(.moore) {
          background: #ff681f;
        }
        :global(.moore:hover) {
          background: #ff681f;
        }
      `}</style>
    </div>
  );
}
