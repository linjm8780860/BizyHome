'use client';

import CustomImage from '@/components/pc/models/customImage';
import VTooltip from '@/components/pc/models/vTooltip';
import { formatCoinAmount } from '@/lib/utils';
import { Play, Star, ThumbsUp } from 'lucide-react';

interface ModelCardProps {
  model: any;
  onClick: (id: string) => void;
  tagname?: (tagId: string) => string;
}

export default function ModelCard({ model, onClick, tagname }: ModelCardProps) {
  const getTagLabel = (tagId: string) => {
    return tagname ? tagname(tagId) : tagId;
  };

  const renderCardContent = () => {
    return (
      <div
        data-model-item
        className="relative bg-[#0f172a] rounded-xl overflow-hidden cursor-pointer shadow-lg border border-slate-800/40 w-full aspect-[182/312] group"
        onClick={() => onClick(model.id)}
      >
        {/* 高保真全屏封面图 */}
        <CustomImage
          picUrl={model.versions?.[0]?.cover_urls || model.cover_urls}
          alt={model.name}
          width={240}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* 底部精美暗部渐变罩 */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

        {/* 左上角精细胶囊标签 */}
        {model.type && (
          <div className="absolute left-3 top-3 z-10 text-white font-inter text-[10px] bg-black/40 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/10 shadow-sm">
            {model.type}
          </div>
        )}

        {/* 标题与数据叠加层 */}
        <div className="absolute bottom-0 left-0 right-0 p-3 flex flex-col gap-1.5 justify-end">
          <VTooltip content={model.name}>
            <h3 className="text-white text-xs font-semibold leading-relaxed line-clamp-2 text-left">
              {model.tags && model.tags.length > 0 && (
                <span className="text-[9px] text-white bg-[#c60003] px-1 inline-block rounded mr-1 shrink-0 font-normal">
                  {getTagLabel(model.tags[0])}
                </span>
              )}
              {model.name}
            </h3>
          </VTooltip>

          {/* 数据指示器栏 (对齐 Figma：播放、收藏、点赞) */}
          <div className="flex gap-2.5 text-[10px] text-slate-300 font-medium mt-0.5 items-center">
            {model.type === 'Workflow' ? (
              <span className="flex items-center gap-1">
                <Play className="w-3 h-3 text-slate-400 fill-slate-400/10" />
                {formatCoinAmount(model.counter?.downloaded_count || 0)}
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Play className="w-3 h-3 text-slate-400 fill-slate-400/10" />
                {formatCoinAmount(model.counter?.used_count || 0)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Star className="w-3 h-3 text-slate-400 fill-slate-400/10" />
              {formatCoinAmount(model.counter?.forked_count || 0)}
            </span>
            <span className="flex items-center gap-1">
              <ThumbsUp className="w-3 h-3 text-slate-400 fill-slate-400/10" />
              {formatCoinAmount(model.counter?.liked_count || 0)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return renderCardContent();
}
