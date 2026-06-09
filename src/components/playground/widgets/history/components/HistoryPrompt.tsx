import React, { useMemo, useState, useRef } from 'react';
import Image from 'next/image';
import copy from '@/assets/images/playground/copy.svg';
import notice from '@/assets/images/playground/notice.svg';
import { showSuccessToast } from '@/utils/toast';
import { usePlaygroundStore } from '@/components/playground/store/playgroundStore';
import {
  buildAssetsFromInputMaterialPayload,
  decodePromptMentionsToPlainText,
  parsePromptWithMentions,
  plainTextToPromptHtml,
} from '@/components/playground/utils/prompt';
import type { InputMaterialPayloadItem, UploadedAsset } from '@/components/playground/types';
import { getVideoSnapshotUrl } from '@/utils/utils';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';
import { cn } from '@/lib/utils';
import { useHistoryPromptExpandState } from '../hooks/useHistoryPromptExpandState';
import { MentionPreview } from '../../prompter/MentionPreview';

const getAssetPreviewSrc = (asset?: UploadedAsset) => {
  if (!asset) return null;
  if (asset.type === 'audio') return audioIcon.src;
  if (asset.type === 'video') return getVideoSnapshotUrl(asset.url);
  return asset.url;
};

const MentionWithPreview = ({ segment }: { segment: any }) => {
  const [showPreview, setShowPreview] = useState(false);
  const [hoverPreviewOpen, setHoverPreviewOpen] = useState(false);
  const anchorRef = useRef<HTMLSpanElement>(null);

  const previewSrc = getAssetPreviewSrc(segment.asset);

  return (
    <>
      <span
        ref={anchorRef}
        className="relative top-px inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 my-0 bg-slate-600/90 text-white rounded-md text-xs font-medium leading-none h-[18px] align-text-bottom whitespace-nowrap border border-white/10 shadow-sm cursor-pointer"
        onMouseEnter={() => setShowPreview(true)}
        onMouseLeave={() => setShowPreview(false)}
      >
        {previewSrc ? (
          <img
            src={previewSrc}
            alt=""
            className="w-[11px] h-[11px] object-cover rounded-sm shrink-0"
          />
        ) : null}
        <span>{segment.label}</span>
      </span>
      {anchorRef.current && segment.asset && (
        <MentionPreview
          asset={segment.asset}
          anchorElement={anchorRef.current}
          isVisible={showPreview || hoverPreviewOpen}
          onHoverPreview={setHoverPreviewOpen}
        />
      )}
    </>
  );
};

export const HistoryPrompt = ({
  prompt,
  inputMaterials,
}: {
  prompt?: string;
  inputMaterials?: InputMaterialPayloadItem;
}) => {
  const restoredAssets = useMemo(
    () => buildAssetsFromInputMaterialPayload(inputMaterials),
    [inputMaterials]
  );
  const promptSegments = useMemo(
    () => parsePromptWithMentions(prompt || '', restoredAssets),
    [prompt, restoredAssets]
  );
  const hasMentions = useMemo(
    () => promptSegments.some(s => s.type === 'mention'),
    [promptSegments]
  );
  const plainTextPrompt = useMemo(
    () => decodePromptMentionsToPlainText(prompt || '', restoredAssets),
    [prompt, restoredAssets]
  );

  const { expandOpen, hovered, promptBodyKey, promptBodyRef, setHovered } =
    useHistoryPromptExpandState({
      prompt,
      contentKey: `${prompt || ''}__${plainTextPrompt}__${promptSegments.length}`,
    });

  if (!prompt) return null;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(plainTextPrompt);
    showSuccessToast('已复制提示词');
  };

  const handleApply = (e: React.MouseEvent) => {
    e.stopPropagation();

    const store = usePlaygroundStore.getState();
    store.setPrompt(plainTextToPromptHtml(plainTextPrompt));
    showSuccessToast('已应用提示词');
  };

  const segmentNodes = promptSegments.map((segment, index) => {
    if (segment.type === 'text') {
      return <span key={`text-${index}`}>{segment.text}</span>;
    }

    return <MentionWithPreview key={`mention-${segment.url}-${index}`} segment={segment} />;
  });

  const inlineToolbar = !hasMentions && (
    <span
      className={cn(
        'inline-flex items-center gap-1 ml-2 align-middle whitespace-nowrap',
        hovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
      )}
    >
      <button
        type="button"
        className="h-6 px-1.5 flex items-center justify-center gap-1 rounded bg-slate-700/50 hover:bg-slate-600 transition-colors text-[11px] font-medium text-slate-300 hover:text-white"
        onClick={handleApply}
      >
        <Image src={notice} alt="" width={12} height={12} className="w-3 h-3 opacity-70" />
        <span>使用提示词</span>
      </button>
      <button
        type="button"
        className="h-6 px-1.5 flex items-center justify-center gap-1 rounded bg-slate-700/50 hover:bg-slate-600 transition-colors text-[11px] font-medium text-slate-300 hover:text-white"
        onClick={handleCopy}
      >
        <Image src={copy} alt="" width={12} height={12} className="w-3 h-3 opacity-70" />
        <span>复制</span>
      </button>
    </span>
  );

  return (
    <div
      className="relative min-w-0 text-[14px] text-foreground/90 font-medium leading-[1.4]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Placeholder to keep layout height stable */}
      <div className="invisible py-1 pl-2 pr-1 pointer-events-none select-none">
        <div className="line-clamp-2 whitespace-normal break-words">
          {segmentNodes}
          {inlineToolbar}
        </div>
      </div>

      {/* Floating prompt container */}
      <div
        className={cn(
          'absolute top-0 left-0 right-0 min-w-0 py-1 pl-2 pr-1 rounded-lg box-border',
          expandOpen
            ? 'z-40 max-h-[calc(0.5rem+1.4em*25)] overflow-y-auto border-none bg-[#1e222b] shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
            : 'z-20 border-none overflow-hidden'
        )}
      >
        <div
          key={promptBodyKey}
          ref={promptBodyRef}
          className={cn('whitespace-normal break-words', !expandOpen && 'line-clamp-2')}
        >
          {segmentNodes}
          {inlineToolbar}
        </div>
      </div>
    </div>
  );
};
