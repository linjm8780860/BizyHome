'use client';

import React from 'react';
import { UserSpaceCounter } from '@/types/userspace';
import VTooltip from '@/components/pc/models/vTooltip';

interface StatsDisplayProps {
  counter: UserSpaceCounter;
  onFollowersClick?: () => void;
  onFollowingClick?: () => void;
}

export default function StatsDisplay({
  counter,
  onFollowersClick,
  onFollowingClick,
}: StatsDisplayProps) {
  // 计算总被使用数
  const totalUsedCount =
    (counter.api_called_count || 0) +
    (counter.model_used_count || 0) +
    (counter.workflow_downloaded_count || 0);

  const formatNumber = (num: number) => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + 'w';
    }
    return num.toString();
  };

  return (
    <div className="flex items-center gap-6 text-sm overflow-x-auto no-scrollbar whitespace-nowrap">
      {/* 关注数 */}
      <div
        className={`flex flex-col items-center transition-colors ${
          onFollowingClick ? 'cursor-pointer hover:text-purple-400' : 'cursor-default'
        }`}
        onClick={onFollowingClick}
      >
        <span className="font-bold text-lg text-white">
          {formatNumber(counter.following_count || 0)}
        </span>
        <span className="text-gray-400 text-xs">关注</span>
      </div>

      {/* 粉丝数 */}
      <div
        className={`flex flex-col items-center transition-colors ${
          onFollowersClick ? 'cursor-pointer hover:text-purple-400' : 'cursor-default'
        }`}
        onClick={onFollowersClick}
      >
        <span className="font-bold text-lg text-white">
          {formatNumber(counter.follower_count || 0)}
        </span>
        <span className="text-gray-400 text-xs">粉丝</span>
      </div>

      <div className="w-px h-8 bg-gray-700 mx-2"></div>

      {/* 获赞数 */}
      <div className="flex flex-col items-center">
        <span className="font-bold text-lg text-white flex items-center gap-1">
          {formatNumber(counter.liked_count || 0)}
        </span>
        <span className="text-gray-400 text-xs">被点赞</span>
      </div>

      {/* 被收藏数 */}
      <div className="flex flex-col items-center">
        <span className="font-bold text-lg text-white flex items-center gap-1">
          {formatNumber(counter.forked_count || 0)}
        </span>
        <span className="text-gray-400 text-xs">被收藏</span>
      </div>

      {/* 被使用数 (带Tooltip) */}
      <VTooltip
        content={
          <div className="flex flex-col gap-2 p-1 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-gray-300">模型被使用:</span>
              <span className="font-medium">{counter.model_used_count || 0}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-gray-300">应用被使用:</span>
              <span className="font-medium">{counter.api_called_count || 0}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-gray-300">工作流被下载:</span>
              <span className="font-medium">{counter.workflow_downloaded_count || 0}</span>
            </div>
          </div>
        }
      >
        <div className="flex flex-col items-center cursor-help">
          <span className="font-bold text-lg text-white flex items-center gap-1">
            {/* <Zap className="w-3 h-3 text-yellow-400 fill-yellow-400" /> */}
            {formatNumber(totalUsedCount)}
          </span>
          <span className="text-gray-400 text-xs border-b border-dashed border-gray-600">
            被使用
          </span>
        </div>
      </VTooltip>
    </div>
  );
}
