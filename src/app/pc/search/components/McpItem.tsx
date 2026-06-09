'use client';

import Image from 'next/image';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import mcpIcon from '@/assets/images/MCP.svg';
import { McpServer } from '@/app/pc/community/types';

interface McpItemProps {
  server: McpServer;
  onClick?: (id: string) => void;
  showBatch?: boolean;
  selected?: boolean;
  onSelect?: (id: string, checked: boolean) => void;
}

export default function McpItem({ server, onClick, showBatch, selected, onSelect }: McpItemProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (showBatch) {
      e.stopPropagation();
      onSelect?.(server.id, !selected);
      return;
    }
    if (!onClick) return;
    onClick(server.id);
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={cn(
        'bg-slate-900 rounded-lg p-4 hover:bg-slate-800 transition-colors cursor-pointer border border-slate-700 flex flex-col h-full relative',
        selected && 'border-4 border-purple-500 rounded-lg'
      )}
      onClick={handleClick}
    >
      {showBatch && (
        <div className="absolute top-4 right-4 z-10" onClick={handleCheckboxClick}>
          <Checkbox
            className="rounded-full bg-purple-500/30 w-5 h-5 data-[state=checked]:border-purple-600 data-[state=checked]:bg-purple-600 data-[state=checked]:text-white dark:data-[state=checked]:border-purple-700 dark:data-[state=checked]:bg-purple-700"
            checked={selected}
            onCheckedChange={checked => onSelect?.(server.id, !!checked)}
          />
        </div>
      )}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center">
          {server.icon && server.icon.startsWith('https') ? (
            <Image
              src={server.icon}
              alt={server.name}
              width={32}
              height={32}
              className="w-full h-full object-cover rounded"
              unoptimized
            />
          ) : (
            <Image src={mcpIcon} alt="MCP图标" width={24} height={24} />
          )}
        </div>
        <h3 className="text-lg font-semibold truncate flex-1" title={server.name}>
          {server.name}
        </h3>
      </div>

      <p className="text-slate-400 text-sm mb-3 line-clamp-2 flex-1">
        {server.intro || '暂无简介'}
      </p>

      <div className="flex items-center gap-2 mt-auto">
        {/* <StatItem
          icon={<ThumbsUp className="w-3 h-3" />}
          count={server.counter?.liked_count || 0}
        />
        <StatItem
          icon={<GitFork className="w-3 h-3" />}
          count={server.counter?.forked_count || 0}
        />
        <StatItem icon={<Play className="w-3 h-3" />} count={server.counter?.used_count || 0} /> */}
      </div>
    </div>
  );
}
