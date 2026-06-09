'use client';

import Image from 'next/image';
import { ThumbsUp, ExternalLink, Star, Play } from 'lucide-react';
import { formatCoinAmount } from '@/lib/utils';
import { McpDetailData } from '@/types/mcp';
import mcpIcon from '@/assets/images/MCP.svg';
interface McpHeaderProps {
  data: McpDetailData;
  isLiked: boolean;
  isForked: boolean;
  onLike: () => void;
  onFork: () => void;
  onCopyUrl: () => void;
}

export default function McpHeader({
  data,
  isLiked,
  isForked,
  onLike,
  onFork,
  onCopyUrl,
}: McpHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 items-center">
        {/* 图标 */}
        <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-lg">
          {data.icon && data.icon.startsWith('https') ? (
            <Image
              src={data.icon}
              alt={data.name}
              width={40}
              height={40}
              className="w-full h-full object-cover rounded"
              unoptimized
            />
          ) : (
            <Image src={mcpIcon} alt="MCP图标" width={32} height={32} />
          )}
        </div>

        {/* 基本信息 */}
        <div className="flex-1">
          <div className="flex gap-4">
            <h1 className="text-xl font-bold">{data.name}</h1>
            <div className="flex items-center gap-2">
              <div className="bg-slate-800 rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px]">
                <Play className="w-3 h-3" />
                <span className="text-xs">
                  {formatCoinAmount(parseInt(data.counter.used_count))}
                </span>
              </div>
              <div
                className={`bg-slate-800 cursor-pointer rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px] hover:text-[#FF9175] transition-colors ${isForked ? 'text-[#FF9175]' : 'text-white'}`}
                onClick={onFork}
              >
                <Star className="w-3 h-3" />
                <span className="text-xs">
                  {formatCoinAmount(parseInt(data.counter.forked_count))}
                </span>
              </div>
              <div
                className={`bg-slate-800 cursor-pointer rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px] hover:text-[#FFE501] transition-colors ${isLiked ? 'text-[#FFE501]' : 'text-white'}`}
                onClick={onLike}
              >
                <ThumbsUp className="w-3 h-3" />
                <span className="text-xs">
                  {formatCoinAmount(parseInt(data.counter.liked_count))}
                </span>
              </div>
              {data.public && (
                <div
                  className="bg-slate-800 cursor-pointer rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px]"
                  onClick={onCopyUrl}
                >
                  <ExternalLink className="w-3 h-3" />
                  <span className="text-xs">分享</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-400 mt-1">
            发布时间：{new Date(data.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>
      <div className="flex">
        <p className="text-sm text-slate-400">{data.intro}</p>
      </div>
    </div>
  );
}
