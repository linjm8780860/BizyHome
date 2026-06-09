import React, { useState } from 'react';
import { PlaygroundTaskDetail, PlaygroundTaskOutput } from '../../../types/api';
import { UploadedAsset } from '../../../types';
import { getOssThumbUrl } from '@/utils/ossCompress';
import {
  AlertCircle,
  PlayCircle,
  Download,
  ImagePlus,
  Info,
  ImageIcon,
  Loader2,
} from 'lucide-react';
import { usePlaygroundStore } from '../../../store/playgroundStore';
import { downloadUrlAsFile } from '@/utils/batchDownload';
import VTooltip from '@/components/pc/models/vTooltip';
import { HistoryDetailModal } from './HistoryDetailModal';
import { cn } from '@/lib/utils';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import {
  isMaterialTypeSupported,
  getNextAssetAssignment,
  checkTypeUploadLimit,
} from '../../../utils/materials';
import { hasLoadedHistoryPreview, markHistoryPreviewLoaded } from '../previewCache';
import { getTaskOriginalRatio } from '../../../utils/mediaInfo';
import { usePlaygroundHistoryStore } from '../../../store/usePlaygroundHistoryStore';

const TaskOutputItem = ({
  out,
  ratio,
  isVideo,
  isListScrolling,
  onImageClick,
  onVideoClick,
  isSingle,
  index,
  taskId,
}: {
  out: PlaygroundTaskOutput;
  ratio?: string;
  isVideo: boolean;
  isListScrolling?: boolean;
  onImageClick: () => void;
  onVideoClick: () => void;
  isSingle?: boolean;
  index: number;
  taskId: string | number;
}) => {
  // 直接使用父组件传入的比例，不再处理异步逻辑
  const finalRatio = ratio;
  const thumb = getOssThumbUrl(out.object_key || '', finalRatio);
  const [isPlaying, setIsPlaying] = useState(false);
  const wasLoadedBefore = hasLoadedHistoryPreview(thumb);
  const [isLoaded, setIsLoaded] = useState(() => wasLoadedBefore);

  const [w, h] =
    finalRatio && finalRatio.includes(':') ? finalRatio.split(':').map(Number) : [1, 1];
  const maxW = w > h ? '380px' : w < h ? '240px' : '300px';
  const aspectStr = finalRatio && finalRatio.includes(':') ? finalRatio.replace(':', '/') : '1/1';

  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  React.useEffect(() => {
    if (!videoRef.current || !isVideo) return;
    if (isPlaying) {
      videoRef.current.play().catch(err => {
        // Silently fail if play is interrupted or blocked
        console.warn('Video play interrupted:', err);
      });
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, isVideo]);

  // audit_status: 0无需审查 1还没审查 2通过 3未通过 4审查报错
  if (out.audit_status === 3) {
    return (
      <div
        className={cn(
          'relative w-full overflow-hidden bg-muted/20 rounded-lg border border-destructive/30',
          isSingle ? '' : 'w-full'
        )}
        style={
          isSingle
            ? { aspectRatio: aspectStr, width: '100%', maxWidth: maxW }
            : { aspectRatio: aspectStr }
        }
      >
        <img
          src={thumb}
          className="absolute inset-0 w-full h-full object-cover"
          alt="审核未通过预览"
          loading="eager"
          onLoad={() => {
            markHistoryPreviewLoaded(thumb);
            setIsLoaded(true);
          }}
        />
        <div className="absolute inset-0 bg-black/65" />
        <div className="relative z-10 w-full h-full flex items-center justify-center p-4 text-center">
          <div className="text-destructive/80 flex flex-col items-center">
            <AlertCircle className="w-6 h-6 mb-2 text-[#ef4445]" />
            <span className="text-xs text-[#ef4445]">内容安全审核未通过</span>
          </div>
        </div>
      </div>
    );
  }

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!out.object_key || isDownloading) return;

    setIsDownloading(true);
    try {
      const url = out.object_key.split('?')[0];
      const ext = url.split('.').pop() || 'png';
      const filename = `bizyair_task_${taskId}_${index + 1}.${ext}`;
      await downloadUrlAsFile(out.object_key, filename);
      showSuccessToast('下载成功');
    } catch (err) {
      console.error('Download failed', err);
      showErrorToast('下载失败，请重试');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSetReference = (e: React.MouseEvent) => {
    e.stopPropagation();

    // get playground store states
    const store = usePlaygroundStore.getState();
    const schema = store.schema;

    // Check if the model supports any materials
    const materialsConfig = schema?.payloads?.find(
      (p: any) => p.component === 'input_materials'
    )?.config;
    if (!materialsConfig || !materialsConfig.supported_materials) {
      showErrorToast('当前模型不支持参考素材');
      return;
    }

    const activeLayoutId = store.uiState.activeLayoutId;
    const activeLayout = materialsConfig.supported_materials.find(
      (m: any) => m.widget_id === activeLayoutId
    );

    if (!activeLayout) {
      showErrorToast('找不到当前布局配置');
      return;
    }

    if (store.assets.some(a => a.url === out.object_key)) {
      showErrorToast('该素材已在参考列表中');
      return;
    }

    // Determine the type of the output we are setting as reference
    const isVid = out.object_key!.match(/\.(mp4|webm|avi|mov)$/i);
    const isAud = out.object_key!.match(/\.(mp3|wav|ogg)$/i);
    const outputType = isVid ? 'video' : isAud ? 'audio' : 'image';

    // Intelligent Assignment: Determine if we should add or replace based on layout and max_upload_num
    const { refId, fieldIndex, shouldReplaceId } = getNextAssetAssignment(
      store.assets,
      activeLayout,
      outputType,
      out.object_key!
    );

    const asset: UploadedAsset = {
      id: Math.random().toString(36).substring(7),
      refId,
      fieldIndex,
      url: out.object_key!,
      type: outputType,
      status: 'done',
      progress: 100,
    };

    // Check if any of the input fields in the active layout support this type
    const isSupported = isMaterialTypeSupported(asset, activeLayout);

    if (!isSupported) {
      const typeLabel = outputType === 'video' ? '视频' : outputType === 'audio' ? '音频' : '图片';
      showErrorToast(`当前布局不支持${typeLabel}作为参考素材`);
      return;
    }

    const targetField = activeLayout.input_fields[fieldIndex];
    if (targetField && !shouldReplaceId) {
      const limitResult = checkTypeUploadLimit(targetField, store.assets, outputType);
      if (!limitResult.allowed) {
        showErrorToast(limitResult.reason || '数量已达上限');
        return;
      }
    }

    const newAsset = asset;

    if (shouldReplaceId) {
      store.removeAsset(shouldReplaceId);
    }
    store.addAsset(newAsset);
    showSuccessToast(
      `已将${outputType === 'video' ? '视频' : outputType === 'audio' ? '音频' : '图片'}设为参考`
    );
  };

  return (
    <div
      className={cn(
        'history-mesh-bg relative overflow-hidden group cursor-zoom-in rounded-[10px]',
        isSingle ? '' : 'w-full'
      )}
      style={
        isSingle
          ? { aspectRatio: aspectStr, width: '100%', maxWidth: maxW }
          : { aspectRatio: aspectStr }
      }
    >
      {isVideo ? (
        <div
          className="w-full h-full"
          onMouseEnter={() => {
            if (!isListScrolling) {
              setIsPlaying(true);
            }
          }}
          onMouseLeave={() => setIsPlaying(false)}
          onClick={onVideoClick}
        >
          <video
            ref={videoRef}
            src={out.object_key}
            className="w-full h-full object-cover"
            muted
            loop
            playsInline
            poster={thumb}
            onLoadedData={() => {
              markHistoryPreviewLoaded(thumb);
              setIsLoaded(true);
            }}
          />
          {!isPlaying && isLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/10 z-10 pointer-events-none">
              <PlayCircle className="w-8 h-8 text-white/80" strokeWidth={1.5} />
            </div>
          )}
        </div>
      ) : (
        <>
          <div
            className={cn(
              'absolute inset-0 bg-[#1A1A24] flex items-center justify-center transition-opacity duration-300',
              isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
            )}
          >
            {!wasLoadedBefore && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
            )}
            <ImageIcon className="w-8 h-8 text-white/[0.03]" />
          </div>
          <img
            src={thumb}
            className={cn(
              'absolute inset-0 w-full h-full object-cover',
              isListScrolling
                ? 'transition-none transform-none'
                : 'transition-transform duration-700 ease-out group-hover:scale-105'
            )}
            alt="生成结果"
            loading="eager"
            onLoad={() => {
              markHistoryPreviewLoaded(thumb);
              setIsLoaded(true);
            }}
            onClick={onImageClick}
          />
        </>
      )}

      {/* 悬浮操作菜单占位 */}
      <div
        className={cn(
          'absolute top-2 right-2 flex items-center gap-[4.5px] px-[6.75px] py-[5.25px] bg-[rgba(21,25,40,0.65)] rounded-[3.75px] transition-opacity z-20',
          isListScrolling ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover:opacity-100'
        )}
      >
        <VTooltip content={isDownloading ? '下载中...' : '下载'}>
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex items-center justify-center p-1 hover:bg-white/10 rounded-[3.75px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDownloading ? (
              <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-white" />
            )}
          </button>
        </VTooltip>

        <VTooltip content="设为参考">
          <button
            onClick={handleSetReference}
            className="flex items-center justify-center p-1 hover:bg-white/10 rounded-[3.75px] transition-colors"
          >
            <ImagePlus className="w-4 h-4 text-white" />
          </button>
        </VTooltip>
      </div>
    </div>
  );
};

export const HistoryResultArea = ({
  task,
  isListScrolling = false,
}: {
  task: PlaygroundTaskDetail;
  isListScrolling?: boolean;
}) => {
  const { status, outputs } = task;
  const numMatches = task.request_params?.output_num?.num || 1;
  const originalRatio = getTaskOriginalRatio(task);
  const ratioCache = usePlaygroundHistoryStore(state => state.ratioCache);
  const ratioCacheVersion = usePlaygroundHistoryStore(state => state.ratioCacheVersion);

  // 判断是否为视频输出
  const isVideoOutput = (out: PlaygroundTaskOutput) =>
    !!out.object_key?.toLowerCase().match(/\.(mp4|webm|avi|mov)$/i) || task.media_type === 'VIDEO';

  // 从 ratioCache 同步读取比例；ratioCacheVersion 变更时触发重渲染以获取更新后的比例
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _rv = ratioCacheVersion;
  const getRatioForOutput = (out: PlaygroundTaskOutput) =>
    originalRatio !== 'auto'
      ? originalRatio
      : (out.id && ratioCache.get(`${task.id}:${out.id}`)) || '1:1';

  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedOutput = outputs?.[selectedIndex];

  const styleNode = (
    <style>{`
      @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }
      @keyframes historyMeshGradient {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      .history-mesh-bg {
        background: linear-gradient(-45deg, #c7d2fe, #ddd6fe, #e9d5ff, #fbcfe8, #a5f3fc, #c7d2fe);
        background-size: 400% 400%;
        animation: historyMeshGradient 3s ease-in-out infinite;
      }
    `}</style>
  );

  if (status === 'Canceled') {
    return (
      <div className="w-full mt-4 p-4 lg:p-5 bg-slate-500/5 border border-slate-500/10 rounded-lg flex items-center gap-3 text-slate-500/80 text-sm leading-relaxed">
        <Info className="shrink-0 w-[18px] h-[18px]" strokeWidth={2} />
        <div>你已取消生成，积分已返还</div>
      </div>
    );
  }

  if (status === 'Pending' || status === 'Preparing' || status === 'Running') {
    const getStatusText = (s: string) => {
      if (s === 'Pending') {
        const queueCount = task.queue_info?.queue_count;
        return queueCount != null && queueCount > 0
          ? `排队中...（还剩${queueCount}位）`
          : '排队中...';
      }
      if (s === 'Preparing') return '准备中...';
      return '生成中...';
    };

    const TaskTimer = () => {
      const [elapsed, setElapsed] = useState(() => {
        let startTs = Date.now();
        if (task.executed_at) {
          const parsed = new Date(task.executed_at).getTime();
          if (!Number.isNaN(parsed)) startTs = parsed;
        } else if (task.created_at) {
          const ts =
            typeof task.created_at === 'number' ? task.created_at : Number(task.created_at);
          startTs = Number.isFinite(ts) ? (ts < 1e12 ? ts * 1000 : ts) : Date.now();
        }
        return Math.max(0, Math.floor((Date.now() - startTs) / 1000));
      });

      React.useEffect(() => {
        let startTs = Date.now();
        if (task.executed_at) {
          const parsed = new Date(task.executed_at).getTime();
          if (!Number.isNaN(parsed)) startTs = parsed;
        } else if (task.created_at) {
          const ts =
            typeof task.created_at === 'number' ? task.created_at : Number(task.created_at);
          startTs = Number.isFinite(ts) ? (ts < 1e12 ? ts * 1000 : ts) : Date.now();
        }

        const interval = setInterval(() => {
          setElapsed(Math.max(0, Math.floor((Date.now() - startTs) / 1000)));
        }, 1000);
        return () => clearInterval(interval);
      }, [task.executed_at, task.created_at]);

      const m = Math.floor(elapsed / 60);
      const s = elapsed % 60;
      const timeStr = m > 0 ? `${m}m ${s}s` : `${s}s`;

      return <span className="font-mono opacity-80">{timeStr}</span>;
    };

    const [w, h] =
      originalRatio && originalRatio.includes(':') ? originalRatio.split(':').map(Number) : [1, 1];
    const maxW = w > h ? '380px' : w < h ? '240px' : '300px';
    const aspectStr =
      originalRatio && originalRatio.includes(':') ? originalRatio.replace(':', '/') : '1/1';

    return (
      <div
        className={cn('w-full mt-4', numMatches === 1 ? 'flex justify-start' : 'grid gap-2.5')}
        style={
          numMatches > 1
            ? { gridTemplateColumns: `repeat(${Math.min(numMatches, 4)}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {styleNode}

        {Array.from({ length: numMatches }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'history-mesh-bg relative overflow-hidden rounded-[10px]',
              numMatches === 1 ? '' : 'w-full'
            )}
            style={
              numMatches === 1
                ? { aspectRatio: aspectStr, width: '100%', maxWidth: maxW }
                : { aspectRatio: aspectStr }
            }
          >
            {/* Shimmer overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full animate-[shimmer_1.8s_infinite]" />

            {/* Top-left Badge */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
              <div className="bg-black/[0.04] text-[#1c1c1e] px-2.5 py-1 rounded-[6px] text-xs font-semibold tracking-wide">
                {getStatusText(status)}
              </div>
              {status === 'Running' && (
                <div className="bg-black/[0.04] text-[#1c1c1e] px-2.5 py-1 rounded-[6px] text-xs font-semibold tracking-wide">
                  <TaskTimer />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (status === 'Failed') {
    const errorMsg = outputs?.[0]?.error_msg_zh || outputs?.[0]?.error_msg || '任务执行失败';
    return (
      <div className="w-full mt-4 p-4 lg:p-5 bg-destructive/5 border border-destructive/20 rounded-lg flex items-start gap-3 text-destructive/90 text-sm leading-relaxed">
        <AlertCircle className="shrink-0 mt-0.5 w-[18px] h-[18px] text-[#ef4445]" strokeWidth={2} />
        <div className="text-[#ef4445]">
          <div className="font-medium mb-1 tracking-wide">生成失败</div>
          <div className="opacity-95 leading-6">{errorMsg}</div>
        </div>
      </div>
    );
  }

  if (status === 'Success') {
    if (!outputs || outputs.length === 0) return null;

    return (
      <>
        {styleNode}
        <div
          className={cn(
            'w-full mt-4',
            outputs.length === 1 ? 'flex justify-start' : 'grid gap-2.5'
          )}
          style={
            outputs.length > 1
              ? { gridTemplateColumns: `repeat(${Math.min(outputs.length, 4)}, minmax(0, 1fr))` }
              : undefined
          }
        >
          {outputs.map((out, index) => {
            if (!out.object_key) return null;

            return (
              <TaskOutputItem
                key={out.id}
                out={out}
                ratio={getRatioForOutput(out)}
                isVideo={isVideoOutput(out)}
                isListScrolling={isListScrolling}
                isSingle={outputs.length === 1}
                onImageClick={() => {
                  setSelectedIndex(index);
                  setIsDetailOpen(true);
                }}
                onVideoClick={() => {
                  setSelectedIndex(index);
                  setIsDetailOpen(true);
                }}
                index={index}
                taskId={task.id}
              />
            );
          })}
        </div>

        {isDetailOpen && selectedOutput && (
          <HistoryDetailModal
            task={task}
            initialIndex={selectedIndex}
            onClose={() => setIsDetailOpen(false)}
          />
        )}
      </>
    );
  }

  return null;
};
