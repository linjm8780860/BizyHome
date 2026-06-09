'use client';

import React from 'react';
import { ThumbsUp, Star, Play } from 'lucide-react';
import UserInfoCard from '@/components/common/UserInfoCard';
import { Button } from '@/components/ui/button';
import { Creation } from '@/types/creations';
import ResourceCard from './ResourceCard';
import { formatDuration } from '@/utils/utils';
import VTooltip from '@/components/pc/models/vTooltip';

//作者信息相关
interface InfoPanelProps {
  creation: Creation;
  owner: any;
  webapp: any;
  workflow: any;
  models: any[];
  isMaking: boolean;
  onMakeSame: () => void;
  formatCount: (num: number) => string | number;
  onFollowChange?: (followed: boolean) => void;
}

export default function InfoPanel({
  creation,
  owner,
  webapp,
  workflow,
  models,
  isMaking,
  onMakeSame,
  formatCount,
  onFollowChange,
}: InfoPanelProps) {
  const mainObject = creation.objects?.[0];
  const fileFormat = mainObject?.ext?.toUpperCase().replace('.', '') || '-';

  const isOwner = creation.source === 'my';
  const canMakeSame = (() => {
    if (isOwner) return true;
    if (!creation.need_follow_to_unlock) return true;
    if (creation.parent_id == undefined || creation.parent_id == 0)
      return creation.owner?.followed === true;
    if (creation.parent_id > 0) return creation.owner?.followed === true;
    return false;
  })();
  const needFollowTip = !canMakeSame && creation.need_follow_to_unlock;
  const size = mainObject ? `${mainObject.width} x ${mainObject.height}` : '-';
  const frameRate = mainObject?.frame_rate ? `${mainObject.frame_rate.split('/')[0]} fps` : null;
  const costTime = formatDuration(creation.src_cost_time);

  return (
    <div className="w-[400px] h-full flex flex-col bg-[#020617] relative flex-shrink-0">
      {/* Fixed Header Section */}
      <div className="flex-shrink-0 px-6 pt-8 pb-4 bg-[#020617] z-10">
        {/* Author Section */}
        {owner && (
          <div className="mb-6">
            <UserInfoCard
              userId={owner.owner_id}
              name={owner.owner_name}
              avatar={owner.owner_avatar}
              initialFollowed={owner.followed}
              onFollowChange={onFollowChange}
              subText={
                <div className="flex gap-4 text-[#94A3B8] text-xs mt-1">
                  <VTooltip content="被使用">
                    <span className="flex items-center gap-1 cursor-help">
                      <Play className="w-3 h-3" /> {formatCount(creation.counter?.used_count || 0)}
                    </span>
                  </VTooltip>
                  <VTooltip content="被收藏">
                    <span className="flex items-center gap-1 cursor-help">
                      <Star className="w-3 h-3" />{' '}
                      {formatCount(creation.counter?.forked_count || 0)}
                    </span>
                  </VTooltip>
                  <VTooltip content="被点赞">
                    <span className="flex items-center gap-1 cursor-help">
                      <ThumbsUp className="w-3 h-3" />{' '}
                      {formatCount(creation.counter?.liked_count || 0)}
                    </span>
                  </VTooltip>
                </div>
              }
              className="bg-transparent p-0 border-none"
            />
          </div>
        )}

        {/* Title & Description */}
        <div className="mb-2">
          <h1 className="text-lg font-semibold text-white mb-2">{creation.name || '作品描述'}</h1>
          {creation.intro && (
            <p className="text-white/60 text-sm leading-relaxed whitespace-pre-wrap max-h-[100px] overflow-y-auto scrollbar-thin">
              {creation.intro}
            </p>
          )}
        </div>

        {/* Works Info Section */}
        <div className="mt-6 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-medium text-[#CBD5E1]">作品信息</h2>
            {!creation.public && (
              <div className="px-2 py-0.5 rounded bg-white/10 text-xs text-white/60 border border-white/10">
                仅自己可见
              </div>
            )}
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between items-center text-sm">
              <span className="text-[#94A3B8]">文件格式</span>
              <span className="text-[#CBD5E1]">{fileFormat}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-[#94A3B8]">尺寸 (px)</span>
              <span className="text-[#CBD5E1]">{size}</span>
            </div>
            {frameRate && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-[#94A3B8]">帧数</span>
                <span className="text-[#CBD5E1]">{frameRate}</span>
              </div>
            )}
            {costTime && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-[#94A3B8]">生成耗时</span>
                <span className="text-[#CBD5E1]">{costTime}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-sm">
              <span className="text-[#94A3B8]">发布时间</span>
              <span className="text-[#CBD5E1]">{creation.created_at}</span>
            </div>
          </div>
        </div>

        {/* Resources Title */}
        {(webapp || workflow || models.length > 0) && (
          <div className="mt-6 pt-4">
            <h2 className="text-base font-medium text-[#CBD5E1]">关联资源</h2>
          </div>
        )}
      </div>

      {/* Scrollable Resources Section */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-4 space-y-6">
        {/* AI App */}
        {webapp && (
          <section>
            <h3 className="text-sm font-medium text-[#94A3B8] mb-3 uppercase tracking-wider">
              AI应用
            </h3>
            <ResourceCard
              type="webapp"
              id={webapp.id}
              name={webapp.name}
              cover_url={webapp.cover_url}
              base_model={webapp.base_model}
              usable={webapp.usable}
              categoryType={webapp.type}
              onClick={() => window.open(`/community/app/${webapp.id}`, '_blank')}
            />
          </section>
        )}

        {/* Workflow */}
        {workflow && (
          <section>
            <h3 className="text-sm font-medium text-[#94A3B8] mb-3 uppercase tracking-wider">
              工作流
            </h3>
            <ResourceCard
              type="workflow"
              id={workflow.id}
              name={workflow.name}
              cover_url={workflow.cover_url}
              base_model={workflow.base_model}
              usable={workflow.usable}
              categoryType={workflow.type}
              onClick={() => window.open(`/community/models/publicity/${workflow.id}`, '_blank')}
            />
          </section>
        )}

        {/* Models */}
        {models.length > 0 && (
          <section>
            <h3 className="text-sm font-medium text-[#94A3B8] mb-3 uppercase tracking-wider">
              模型
            </h3>
            <div className="space-y-3">
              {models.map((model: any, idx: number) => (
                <ResourceCard
                  key={idx}
                  type="model"
                  id={model.id}
                  name={model.name || '未命名模型'}
                  cover_url={model.cover_url}
                  base_model={model.base_model}
                  usable={model.usable}
                  version={model.version}
                  categoryType={model.type}
                  onClick={() => window.open(`/community/models/publicity/${model.id}`, '_blank')}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Footer Fixed Button */}
      <div className="flex-shrink-0 p-6 bg-[#020617]  z-10">
        <VTooltip content="您需要先关注作者" disabled={!needFollowTip} delayDuration={0}>
          <span className="block cursor-not-allowed">
            <Button
              onClick={onMakeSame}
              disabled={!(webapp || workflow || creation.content_url) || isMaking || needFollowTip}
              className="w-full h-10 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-base shadow-lg shadow-purple-900/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              {isMaking ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>处理中...</span>
                </div>
              ) : (
                '做同款'
              )}
            </Button>
          </span>
        </VTooltip>
      </div>
    </div>
  );
}
