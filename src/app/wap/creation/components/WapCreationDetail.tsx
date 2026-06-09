'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { creationsService } from '@/services/creationsService';
import { userspaceApi } from '@/services/userspaceService';
import { Creation, CreationObject } from '@/types/creations';
import { useCreationActions } from '@/components/creations/detail/useCreationActions';
import { formatCompactNumber } from '@/utils/utils';
import { isVideoFile } from '@/utils/fileTypes';
import { eventManager } from '@/lib/eventManager';
import {
  ChevronLeft,
  ThumbsUp,
  Play,
  Star,
  Loader2,
  Calendar,
  Cpu,
  ExternalLink,
} from 'lucide-react';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import type { SsrFetchError } from '@/lib/ssrFetch';

interface WapCreationDetailProps {
  id: number;
  initialCreation?: Creation | null;
  initialError?: SsrFetchError;
}

function getCreationErrorMessage(error?: SsrFetchError) {
  if (!error) return '未找到该作品';
  if (error.status === 0) return '作品详情加载失败，请稍后重试';
  if (error.status === 401 || error.status === 403) return '作品不存在或暂无访问权限';
  if (error.status === 404) return '未找到该作品';
  return '作品不存在或暂无访问权限';
}

export default function WapCreationDetail({
  id,
  initialCreation,
  initialError,
}: WapCreationDetailProps) {
  const router = useRouter();
  const [creation, setCreation] = useState<Creation | null>(initialCreation ?? null);
  const [notFound, setNotFound] = useState(Boolean(initialError));
  const [errorMessage, setErrorMessage] = useState(getCreationErrorMessage(initialError));
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [loadingFollow, setLoadingFollow] = useState(false);

  const sliderRef = useRef<HTMLDivElement>(null);

  const { handleLike, handleFork, handleShare } = useCreationActions(creation, setCreation);

  // 身体防滚动
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // 获取详情
  const fetchDetail = useCallback(async () => {
    try {
      setNotFound(false);
      const res = await creationsService.getCreationDetail(id);
      if (res?.data) {
        setCreation(res.data);
      } else {
        setCreation(null);
        setNotFound(true);
        setErrorMessage(getCreationErrorMessage(res?.code === 401 ? { status: 401 } : undefined));
      }
    } catch (error) {
      console.error('WAP Detail fetch failed', error);
      setCreation(null);
      setNotFound(true);
      setErrorMessage(getCreationErrorMessage({ status: 0 }));
    }
  }, [id]);

  useEffect(() => {
    if (initialError) {
      setCreation(null);
      setNotFound(true);
      setErrorMessage(getCreationErrorMessage(initialError));
      return;
    }

    if (initialCreation) {
      setCreation(initialCreation);
      setNotFound(false);
      return;
    }

    if (id) {
      fetchDetail();
    }
  }, [id, fetchDetail, initialError, initialCreation]);

  // 处理返回列表页
  const handleClose = () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('creationId')) {
      url.searchParams.delete('creationId');
      const newSearch = url.searchParams.toString();
      router.replace(`${url.pathname}${newSearch ? `?${newSearch}` : ''}`, {
        scroll: false,
      });
    } else {
      router.back();
    }
  };

  // 轮播滚动处理
  const handleSliderScroll = () => {
    if (sliderRef.current) {
      const { scrollLeft, clientWidth } = sliderRef.current;
      if (clientWidth > 0) {
        const index = Math.round(scrollLeft / clientWidth);
        setCurrentImgIndex(index);
      }
    }
  };

  // 切换关注状态
  const handleFollowToggle = async () => {
    const ownerId = creation?.owner?.owner_id || creation?.original_owner?.owner_id;
    if (!ownerId || loadingFollow) return;

    setLoadingFollow(true);
    try {
      await userspaceApi.toggleFollow(ownerId);

      const newFollowedState = !creation?.owner?.followed;

      setCreation(prev => {
        if (!prev) return null;
        const next = { ...prev };
        if (next.owner) {
          next.owner = { ...next.owner, followed: newFollowedState };
        }
        if (next.original_owner) {
          next.original_owner = { ...next.original_owner, followed: newFollowedState };
        }
        return next;
      });

      // 向上反馈更新
      eventManager.emit('creation:update', {
        id: creation.id,
        followed: newFollowedState,
      });

      showSuccessToast(newFollowedState ? '关注成功' : '已取消关注');
    } catch (err) {
      console.error('Follow failed', err);
      showErrorToast('操作失败，请重试');
    } finally {
      setLoadingFollow(false);
    }
  };

  let view: React.ReactNode = null;

  if (notFound) {
    view = (
      <div className="flex flex-col items-center justify-center w-full h-screen bg-[#020617] text-white px-6">
        <p className="text-base text-slate-400 text-center">{errorMessage}</p>
        <button
          onClick={handleClose}
          className="mt-6 h-10 px-6 bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-medium rounded-full text-sm transition-all"
        >
          返回列表
        </button>
      </div>
    );
  } else if (!creation) {
    view = (
      <div className="flex flex-col items-center justify-center w-full h-screen bg-[#020617] text-white">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin mb-2" />
        <p className="text-xs text-slate-500">正在加载精彩内容...</p>
      </div>
    );
  } else {
    const images: Partial<CreationObject>[] = creation.objects?.length
      ? creation.objects
      : creation.image_url
        ? [{ key: creation.image_url }]
        : creation.cover_url
          ? [{ key: creation.cover_url }]
          : [];

    const getImageUrl = (key: string) => {
      if (!key) return '';
      if (key.startsWith('http')) return key;
      const baseUrl = creation?.content_url || '';
      return baseUrl.endsWith('/') ? `${baseUrl}${key}` : `${baseUrl}/${key}`;
    };

    const owner = creation.owner || creation.original_owner;
    const workflow = creation.resources_used?.workflow;
    const webapp = creation.resources_used?.webapp;
    const models = creation.resources_used?.models || [];
    const isOwner = creation.source === 'my';

    // 关注提示与锁判定
    // const canMakeSame = (() => {
    //   if (isOwner) return true;
    //   if (!creation.need_follow_to_unlock) return true;
    //   return owner?.followed === true;
    // })();
    // const needFollowTip = !canMakeSame && creation.need_follow_to_unlock;

    // 模型标签徽章的颜色分类映射表
    const getModelBadgeStyles = (category: string) => {
      const key = (category || '').toLowerCase();
      if (key.includes('checkpoint')) {
        return { bg: 'bg-[#6e29f6]/20 text-[#cb3dfc]', text: 'Checkpoint' };
      }
      if (key.includes('lora')) {
        return { bg: 'bg-[#ff4d4f]/20 text-[#ff4d4f]', text: 'LoRA' };
      }
      if (key.includes('vae')) {
        return { bg: 'bg-[#655630] text-[#fadb14]', text: 'VAE' };
      }
      return { bg: 'bg-[#475569] text-[#cbd5e1]', text: 'Other' };
    };

    const renderResourceCard = (type: 'webapp' | 'workflow' | 'model', resData: any) => {
      if (!resData) return null;
      const isModel = type === 'model';
      const badge = isModel
        ? getModelBadgeStyles(resData.categoryType || resData.type || '')
        : null;

      // 定向跳转逻辑
      const handleCardClick = () => {
        if (type === 'webapp') {
          window.open(`/community/app/${resData.id}`, '_blank');
        } else {
          window.open(`/community/models/publicity/${resData.id}`, '_blank');
        }
      };

      const cardCover = resData.cover_url ? getImageUrl(resData.cover_url) : '';

      return (
        <div
          key={resData.id}
          onClick={handleCardClick}
          className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl active:scale-[0.98] transition-all mb-3.5"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* 封面小图 */}
            {cardCover ? (
              <img
                src={cardCover}
                alt={resData.name}
                className="w-10 h-10 object-cover rounded-lg border border-slate-700 flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 bg-slate-800 flex items-center justify-center text-slate-500 rounded-lg text-[9px] flex-shrink-0">
                无封面
              </div>
            )}

            {/* 名称与底色分类 */}
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-slate-200 truncate mb-1">
                {resData.name || '未命名资源'}
              </span>
              <div className="flex items-center gap-1.5">
                {resData.base_model && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                    {resData.base_model}
                  </span>
                )}
                {resData.version && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-[#6e29f6] text-white rounded">
                    {resData.version}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 右侧徽章分类（仅模型显示） */}
          {isModel && badge && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge.bg}`}>
              {badge.text}
            </span>
          )}

          <ExternalLink className="w-3.5 h-3.5 text-slate-500 ml-2" />
        </div>
      );
    };

    view = (
      <div className="flex flex-col h-full w-full bg-[#0f172a] text-white relative">
        {/* 顶部悬浮控制栏 */}
        <div className="absolute top-4 inset-x-4 flex justify-between items-center z-30 pointer-events-none">
          {/* 返回 */}
          <button
            onClick={handleClose}
            className="w-9 h-9 flex items-center justify-center bg-slate-900/60 backdrop-blur-md text-white rounded-xl active:scale-90 transition-all border border-slate-800/40 pointer-events-auto"
          >
            <ChevronLeft className="w-6 h-6 text-slate-200" />
          </button>

          {/* 分享 */}
          <button
            onClick={handleShare}
            className="w-9 h-9 flex items-center justify-center bg-slate-900/60 backdrop-blur-md text-white rounded-xl active:scale-90 transition-all border border-slate-800/40 pointer-events-auto"
          >
            <ExternalLink className="w-5 h-5 text-slate-200" />
          </button>
        </div>

        {/* 可滚动的主内容区 */}
        <div className="flex-1 overflow-y-auto pb-24 custom-gallery-scrollbar">
          {/* 1. 顶部大图多图轮播区 */}
          <div className="relative w-full aspect-[3/4] max-h-[500px] bg-slate-950 overflow-hidden">
            {images.length > 0 ? (
              <>
                <div
                  ref={sliderRef}
                  onScroll={handleSliderScroll}
                  className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {images.map((img, idx) => {
                    const mediaUrl = img.key ? getImageUrl(img.key) : '';
                    const isVideo = img.ext && isVideoFile(img.ext);

                    return (
                      <div
                        key={idx}
                        className="snap-start flex-shrink-0 w-full h-full flex items-center justify-center bg-slate-950 relative"
                      >
                        {isVideo ? (
                          <video
                            src={mediaUrl}
                            controls
                            playsInline
                            className="w-full h-full object-contain"
                            poster={
                              creation.cover_url ? getImageUrl(creation.cover_url) : undefined
                            }
                          />
                        ) : (
                          <img
                            src={mediaUrl}
                            alt={`${creation.name || 'image'}-${idx}`}
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* 轮播小点指示 */}
                {images.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
                    {images.map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1 rounded-full transition-all duration-300 ${
                          currentImgIndex === idx ? 'w-4 bg-slate-100' : 'w-1.5 bg-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                <span>暂无作品效果图</span>
              </div>
            )}
          </div>

          {/* 2. 作者与信息描述面板 */}
          <div className="px-4 pt-5 pb-3">
            {/* 作者卡片 */}
            {owner && (
              <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      owner.owner_avatar ||
                      'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'
                    }
                    alt={owner.owner_name}
                    className="w-10 h-10 rounded-full border border-slate-700 object-cover"
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-slate-100 leading-tight">
                      {owner.owner_name}
                    </span>
                    <div className="flex items-center gap-2.5 text-[10px] text-slate-400 mt-1">
                      <span className="flex items-center gap-0.5">
                        <Play className="w-2.5 h-2.5" />{' '}
                        {formatCompactNumber(creation.counter?.used_count || 0)}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5" />{' '}
                        {formatCompactNumber(creation.counter?.forked_count || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 关注作者按钮 */}
                {!isOwner && (
                  <button
                    onClick={handleFollowToggle}
                    disabled={loadingFollow}
                    className={`h-7 px-4 rounded-full text-xs font-semibold flex items-center justify-center transition-all ${
                      owner.followed
                        ? 'bg-slate-800 text-slate-400 border border-slate-700'
                        : 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white'
                    }`}
                  >
                    {loadingFollow ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : owner.followed ? (
                      '已关注'
                    ) : (
                      '关注'
                    )}
                  </button>
                )}
              </div>
            )}

            {/* 标题 & 详情描述 */}
            <h1 className="text-base font-semibold text-white mb-2">
              {creation.name || '未命名作品'}
            </h1>
            {creation.intro ? (
              <p className="text-slate-300 text-xs leading-relaxed whitespace-pre-wrap mb-4">
                {creation.intro}
              </p>
            ) : (
              <p className="text-slate-500 text-xs italic mb-4">暂无详细介绍说明</p>
            )}

            {/* 属性：发布时间 & 生成工具 */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 px-3 bg-slate-900/40 rounded-xl border border-slate-800 text-[11px] text-slate-400 mb-6">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-purple-400" />
                <span>发布时间：{creation.created_at || '-'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                <span>生成工具：ComfyUI</span>
              </div>
            </div>

            {/* 3. 关联资源部分 */}
            {(webapp || workflow || models.length > 0) && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold text-slate-200 border-l-2 border-purple-500 pl-2.5 mb-3.5">
                  关联资源
                </h3>

                {/* AI 应用 */}
                {webapp && (
                  <div className="mb-4">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      AI应用
                    </div>
                    {renderResourceCard('webapp', webapp)}
                  </div>
                )}

                {/* 工作流 */}
                {workflow && (
                  <div className="mb-4">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      工作流
                    </div>
                    {renderResourceCard('workflow', workflow)}
                  </div>
                )}

                {/* 模型列表 */}
                {models.length > 0 && (
                  <div className="mb-4">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      模型
                    </div>
                    {models.map((model: any) => renderResourceCard('model', model))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 4. 底部固定悬浮条 - 高度 88px */}
        <div className="absolute bottom-0 inset-x-0 h-20 bg-slate-900 border-t border-slate-800 px-4 flex items-center justify-between gap-3 z-30">
          {/* 做同款主按钮（暂时隐藏，之后启用）
          <button
            onClick={handleMakeSame}
            disabled={!(webapp || workflow || creation.content_url) || isMaking || needFollowTip}
            className={`flex-1 h-11 flex items-center justify-center font-semibold rounded-xl text-sm transition-all ${
              needFollowTip
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-purple-600 hover:bg-purple-500 active:scale-[0.98] text-white shadow-lg shadow-purple-900/20'
            }`}
          >
            {isMaking ? (
              <div className="flex items-center gap-1.5">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>处理中...</span>
              </div>
            ) : needFollowTip ? (
              '须先关注作者解锁同款'
            ) : (
              '做同款'
            )}
          </button>
          */}

          {/* 喜欢/点赞统计按钮 */}
          <button
            onClick={handleLike}
            className={`flex-1 h-11 flex items-center justify-center bg-[#1e293b]/60 hover:bg-slate-800 active:scale-95 text-slate-200 rounded-xl transition-all gap-2 border border-slate-800 ${
              creation.liked ? 'bg-purple-600/20 border-purple-500/40 text-purple-400' : ''
            }`}
          >
            <ThumbsUp
              className={`w-4 h-4 ${creation.liked ? 'text-purple-400 fill-purple-400 scale-110' : 'text-slate-400'}`}
            />
            <span className="text-sm font-semibold">
              {formatCompactNumber(creation.counter?.liked_count || 0)}
            </span>
          </button>

          {/* 收藏按钮 */}
          <button
            onClick={handleFork}
            className={`flex-1 h-11 flex items-center justify-center bg-[#1e293b]/60 hover:bg-slate-800 active:scale-95 text-slate-200 rounded-xl transition-all border border-slate-800 ${
              creation.forked ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : ''
            }`}
          >
            <Star
              className={`w-4.5 h-4.5 ${creation.forked ? 'text-amber-400 fill-amber-400 scale-110' : 'text-slate-400'}`}
            />
          </button>
        </div>
      </div>
    );
  }

  return view;
}
