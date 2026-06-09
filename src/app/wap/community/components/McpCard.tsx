'use client';

import Image from 'next/image';
import { ThumbsUp, GitFork, Play } from 'lucide-react';
import mcpIcon from '@/assets/images/MCP.svg';
import { formatCoinAmount } from '@/lib/utils';

export interface McpServer {
  id: string;
  name: string;
  description: string;
  intro?: string;
  user_name: string;
  user_avatar: string;
  created_at: string;
  updated_at: string;
  call_count: number;
  fork_count: number;
  like_count: number;
  star_count: number;
  tags: string[];
  icon?: string;
  counter?: {
    forked_count: number;
    liked_count: number;
    used_count?: number;
  };
}

interface McpCardProps {
  server: McpServer;
  onClick: (id: string) => void;
}

export default function McpCard({ server, onClick }: McpCardProps) {
  const parsedLiked = server.counter?.liked_count || 0;
  const parsedForked = server.counter?.forked_count || 0;
  const parsedUsed = server.counter?.used_count || 0;

  const renderStatItem = (icon: any, count?: number) => {
    const formattedCount = formatCoinAmount(count ?? 0);
    return (
      <div className="bg-[#1e293b] rounded-full py-0.5 px-1.5 flex items-center gap-0.5 text-[9px] text-slate-300 font-medium">
        {icon}
        <span>{formattedCount}</span>
      </div>
    );
  };

  const renderCardContent = () => {
    return (
      <div
        className="bg-[#0f172a] rounded-lg p-3 hover:bg-[#1e293b] transition-all cursor-pointer border border-[#334155] shadow-lg flex flex-col h-[132px]"
        onClick={() => onClick(server.id)}
      >
        {/* 图标和名称 */}
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center rounded overflow-hidden bg-slate-800">
            {server.icon && server.icon.startsWith('https') ? (
              <img src={server.icon} alt={server.name} className="w-full h-full object-cover" />
            ) : (
              <Image src={mcpIcon} alt="MCP" width={16} height={16} />
            )}
          </div>
          <h4 className="text-xs font-semibold text-slate-100 truncate flex-1" title={server.name}>
            {server.name}
          </h4>
        </div>

        {/* 简介 */}
        <p className="text-slate-400 text-[10px] mb-2 line-clamp-2 leading-relaxed flex-1">
          {server.intro || '暂无简介'}
        </p>

        {/* 统计信息 */}
        <div className="flex items-center gap-1.5 mt-auto pt-1">
          {renderStatItem(<ThumbsUp className="w-2.5 h-2.5 text-slate-400" />, parsedLiked)}
          {renderStatItem(<GitFork className="w-2.5 h-2.5 text-slate-400" />, parsedForked)}
          {renderStatItem(<Play className="w-2.5 h-2.5 text-slate-400" />, parsedUsed)}
        </div>
      </div>
    );
  };

  return renderCardContent();
}
