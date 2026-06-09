import React, { useState } from 'react';
import { PlaygroundTaskDetail } from '../../../types/api';
import { Info } from 'lucide-react';
import { formatDuration } from '@/utils/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { showSuccessToast } from '@/utils/toast';
import { cn } from '@/lib/utils';
import { CoinIcon } from '../../../components/CoinIcon';

function getRatioDisplay(rp: PlaygroundTaskDetail['request_params']): string {
  if (rp?.aspect_ratio?.value != null && rp.aspect_ratio.value !== '')
    return String(rp.aspect_ratio.value);

  if (rp?.image_resolution_kit?.ratio && rp.image_resolution_kit.ratio.includes(':'))
    return String(rp.image_resolution_kit.ratio);

  if (rp?.video_resolution_kit?.ratio && rp.video_resolution_kit.ratio.includes(':'))
    return String(rp.video_resolution_kit.ratio);

  if (rp?.image_resolution_kit?.width && rp.image_resolution_kit?.height) {
    return `${rp.image_resolution_kit.width}x${rp.image_resolution_kit.height}`;
  }

  return '—';
}

function getResolutionDisplay(rp: PlaygroundTaskDetail['request_params']): string | null {
  if (rp?.image_resolution_kit?.resolution) return String(rp.image_resolution_kit.resolution);
  if (rp?.video_resolution_kit?.resolution) return String(rp.video_resolution_kit.resolution);
  return null;
}

function formatFullCreatedAt(dateObj: Date): string {
  if (Number.isNaN(dateObj.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dateObj);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find(p => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-6 text-left">
    <span className="shrink-0 text-muted-foreground">{label}</span>
    <span className="min-w-0 text-right font-medium text-foreground break-words">{value}</span>
  </div>
);

function getCoinCostDisplay(task: PlaygroundTaskDetail): React.ReactNode | null {
  if (task.coin_cost == null || task.coin_type == null) return null;
  const isFree = task.coin_type === 0;
  return (
    <span className="inline-flex items-center gap-1">
      {!isFree && <CoinIcon type={task.coin_type} size={14} />}
      {isFree ? '免费' : task.coin_cost}
    </span>
  );
}

export const HistoryMeta = ({ task }: { task: PlaygroundTaskDetail }) => {
  const [copyDisabled, setCopyDisabled] = useState(false);
  const { request_params, playground, media_type, outputs } = task;

  const mediaTypeLabel = media_type === 'VIDEO' ? '视频生成' : '图像生成';
  const modelName =
    playground?.display_name ||
    request_params?.display_name ||
    request_params?.model_name ||
    '任务';

  const tags: string[] = [];

  if (modelName) {
    tags.push(modelName);
  }

  const getDims = () => {
    if (request_params?.image_resolution_kit) {
      const kit = request_params.image_resolution_kit;
      if (kit.ratio && kit.ratio.includes(':')) tags.push(kit.ratio);
      if (kit.resolution) tags.push(kit.resolution);
      if (!kit.ratio && kit.width && kit.height) {
        tags.push(`${kit.width}x${kit.height}`);
      }
    } else if (request_params?.video_resolution_kit) {
      const kit = request_params.video_resolution_kit;
      if (kit.ratio && kit.ratio.includes(':')) tags.push(kit.ratio);
      if (kit.resolution) tags.push(kit.resolution);
    }
  };
  getDims();

  if (request_params?.prompter?.optimize_prompt) {
    tags.push('提示词优化');
  }

  const ratioLabel = media_type === 'VIDEO' ? '视频比例' : '图像比例';
  const ratioDisplay = getRatioDisplay(request_params);
  const resolutionDisplay = getResolutionDisplay(request_params);

  const videoDurationSec = request_params?.video_duration?.duration;
  const videoDurationLabel =
    typeof videoDurationSec === 'number' && videoDurationSec > 0 ? `${videoDurationSec}s` : null;

  const runCostMs = outputs?.[0]?.cost_time;
  const runCostLabel = runCostMs != null && runCostMs > 0 ? formatDuration(runCostMs) : null;

  const ts = typeof task.created_at === 'number' ? task.created_at : Number(task.created_at);
  const ms = Number.isFinite(ts) ? (ts < 1e12 ? ts * 1000 : ts) : Date.now();
  const dateObj = new Date(ms);
  const fullTimeStr = formatFullCreatedAt(dateObj);

  return (
    <div className="flex flex-wrap gap-1.5 mt-1 opacity-80 items-center">
      {tags.map((tag, idx) => (
        <span
          key={idx}
          className="px-1.5 py-0.5 whitespace-nowrap bg-muted text-muted-foreground bg-opacity-60 rounded border border-border/40 text-[10px] sm:text-xs"
        >
          {tag}
        </span>
      ))}

      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] sm:text-xs',
                'text-muted-foreground/80 hover:text-foreground/90',
                'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring/50'
              )}
            >
              详细信息
              <Info className="h-3 w-3 shrink-0 opacity-70" aria-hidden />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="start"
            sideOffset={8}
            className={cn(
              'max-w-[min(320px,calc(100vw-24px))] border border-white/20 bg-[#0b1220] p-3 text-xs z-[120]',
              'text-white shadow-xl'
            )}
          >
            <div className="flex flex-col gap-2.5">
              <DetailRow label="类型" value={mediaTypeLabel} />
              <DetailRow label={ratioLabel} value={ratioDisplay} />
              {resolutionDisplay && <DetailRow label="分辨率" value={resolutionDisplay} />}
              {videoDurationLabel ? (
                <DetailRow label="视频时长" value={videoDurationLabel} />
              ) : null}
              {runCostLabel ? <DetailRow label="运行耗时" value={runCostLabel} /> : null}
              {getCoinCostDisplay(task) && (
                <DetailRow label="运行费用" value={getCoinCostDisplay(task)} />
              )}
              <DetailRow label="生成时间" value={fullTimeStr} />
              <DetailRow label="任务ID" value={String(task.id)} />
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <span
        className={cn(
          'text-[10px] sm:text-xs text-muted-foreground/50 cursor-pointer hover:text-muted-foreground/80 transition-colors',
          copyDisabled && 'opacity-50 cursor-not-allowed'
        )}
        onClick={async e => {
          e.stopPropagation();
          if (copyDisabled) return;
          setCopyDisabled(true);
          await navigator.clipboard.writeText(String(task.id));
          showSuccessToast('复制成功');
          setTimeout(() => setCopyDisabled(false), 1000);
        }}
        title="点击复制任务ID"
      >
        ID: {task.id}
      </span>
    </div>
  );
};
