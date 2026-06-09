import { InputMaterialPayloadItem, UploadedAsset } from '../types';
import { isAudioFile, isVideoFile } from '@/utils/fileTypes';

export type PromptMentionKind = 'image' | 'video' | 'audio';

export type PromptSegment =
  | {
      type: 'text';
      text: string;
    }
  | {
      type: 'mention';
      mentionType: PromptMentionKind;
      index: number;
      url: string;
      label: string;
      asset?: UploadedAsset;
    };

const PROMPT_MENTION_REGEX = /<<<\s*(image|video|audio)\s+(\d+):([\s\S]*?)>>>/gi;

/**
 * 将 Tiptap 内部富文本带 HTML 的 Prompt 格式化为纯文本加上特定资源占位符的形式
 * 例如： <p>测试<span data-type="mention"...>@图片1</span></p> => 测试<<<image 1:url>>>
 */
export function formatPromptWithMentions(rawPrompt: string, assets: UploadedAsset[]): string {
  if (!rawPrompt) return '';

  let finalPrompt = rawPrompt;

  // Extract tiptap mention HTML and format via a temporary token to avoid being stripped
  finalPrompt = finalPrompt.replace(
    /<span[^>]*data-type="mention"[^>]*data-id="([^"]+)"[^>]*>.*?<\/span>/g,
    (match, id) => {
      const asset = assets.find(a => a.id === id);
      if (!asset) return ''; // skip missing assets

      const isVid = asset.type === 'video' || /\.(mp4|wmv|avi|mov|webm)$/i.test(asset.url);
      const typeStr = isVid ? 'video' : 'image';
      const matchNum = asset.refId.match(/\d+/);
      const num = matchNum ? matchNum[0] : '1';
      return `__MENTION_TOKEN_START__${typeStr} ${num}:${asset.url}__MENTION_TOKEN_END__`;
    }
  );

  // Strip remaining HTML tags (like <p>, <br>) and unescape entities
  finalPrompt = finalPrompt
    .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, '<p></p>') // Ensure Tiptap's empty paragraph placeholder does not add an extra newline
    .replace(/<\/p>\s*<p>/g, '\n') // Convert paragraph breaks to newlines
    .replace(/<br\s*\/?>/g, '\n') // Convert line breaks
    .replace(/<[^>]+>/g, '') // Strip remaining HTML tags
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

  // Replace temporary tokens with final <<<...>>> syntax
  finalPrompt = finalPrompt.replace(
    /__MENTION_TOKEN_START__(.*?)__MENTION_TOKEN_END__/g,
    '<<<$1>>>'
  );

  return finalPrompt.trim();
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getPromptMentionLabel = (
  mentionType: PromptMentionKind,
  index: number,
  asset?: UploadedAsset
) => {
  if (asset?.refId) return asset.refId;

  if (mentionType === 'video') return `视频${index}`;
  if (mentionType === 'audio') return `音频${index}`;
  return `图片${index}`;
};

const getAssetNumericIndex = (asset: UploadedAsset) => {
  const matched = asset.refId?.match(/\d+/);
  return matched ? Number(matched[0]) : null;
};

const isAssetTypeMatched = (asset: UploadedAsset, mentionType: PromptMentionKind) => {
  if (mentionType === 'video') return asset.type === 'video';
  if (mentionType === 'audio') return asset.type === 'audio';
  return asset.type === 'image';
};

const findAssetForPromptMention = (
  mentionType: PromptMentionKind,
  index: number,
  url: string,
  assets: UploadedAsset[]
) => {
  const assetByUrl = assets.find(asset => asset.url === url);
  if (assetByUrl) return assetByUrl;

  return assets.find(asset => {
    if (!isAssetTypeMatched(asset, mentionType)) return false;
    return getAssetNumericIndex(asset) === index;
  });
};

export function hasEncodedPromptMentions(rawPrompt?: string): boolean {
  if (!rawPrompt) return false;
  return /<<<\s*(image|video|audio)\s+\d+:([\s\S]*?)>>>/i.test(rawPrompt);
}

export function buildAssetsFromInputMaterialPayload(
  inputMaterials?: InputMaterialPayloadItem
): UploadedAsset[] {
  if (!inputMaterials?.inputs?.length) return [];

  let imageIndex = 0;
  let videoIndex = 0;
  let audioIndex = 0;

  // 辅助函数：将新旧结构统一标准化为 [{ url, inferredType }, ...]
  const extractUrlsWithTypes = (
    row: any
  ): { url: string; inferredType?: UploadedAsset['type'] }[] => {
    if (Array.isArray(row)) {
      // 兼容旧的 string[]
      return row.filter(Boolean).map((url: string) => ({ url }));
    } else {
      // 新的 InputMaterialSlot 对象结构
      const items: { url: string; inferredType: UploadedAsset['type'] }[] = [];
      if (Array.isArray(row.images)) {
        row.images
          .filter(Boolean)
          .forEach((url: string) => items.push({ url, inferredType: 'image' }));
      }
      if (Array.isArray(row.videos)) {
        row.videos
          .filter(Boolean)
          .forEach((url: string) => items.push({ url, inferredType: 'video' }));
      }
      if (Array.isArray(row.audios)) {
        row.audios
          .filter(Boolean)
          .forEach((url: string) => items.push({ url, inferredType: 'audio' }));
      }
      return items;
    }
  };

  const normalizedInputs = inputMaterials.inputs.map(extractUrlsWithTypes);

  const classicFramePair =
    inputMaterials.layout === 'pair' &&
    normalizedInputs.length === 2 &&
    normalizedInputs.every(row => row.length <= 1) &&
    normalizedInputs.every(
      row => !row.some(item => isAudioFile(item.url) || isVideoFile(item.url))
    );

  return normalizedInputs.flatMap((row, fieldIndex) =>
    row.map((item, itemIndex) => {
      const { url, inferredType } = item;
      const isVideo = inferredType === 'video' || isVideoFile(url);
      const isAudio = inferredType === 'audio' || isAudioFile(url);

      let refId = '';
      let type: UploadedAsset['type'] = 'image';

      if (classicFramePair) {
        refId = fieldIndex === 0 ? '首帧' : '尾帧';
        type = 'image';
      } else if (isVideo) {
        videoIndex += 1;
        refId = `视频${videoIndex}`;
        type = 'video';
      } else if (isAudio) {
        audioIndex += 1;
        refId = `音频${audioIndex}`;
        type = 'audio';
      } else {
        imageIndex += 1;
        refId = `图片${imageIndex}`;
        type = 'image';
      }

      return {
        id: `restored-${fieldIndex}-${itemIndex}-${type}`,
        refId,
        url,
        type,
        file: null,
        status: 'done',
        progress: 100,
        fieldIndex: inputMaterials.layout === 'pair' ? fieldIndex : undefined,
      };
    })
  );
}

export function parsePromptWithMentions(
  rawPrompt: string,
  assets: UploadedAsset[] = []
): PromptSegment[] {
  if (!rawPrompt) return [];

  const segments: PromptSegment[] = [];
  let lastIndex = 0;
  let matched: RegExpExecArray | null;
  const regex = new RegExp(PROMPT_MENTION_REGEX);

  while ((matched = regex.exec(rawPrompt)) !== null) {
    const [fullMatch, rawType, rawIndex, rawUrl] = matched;
    const startIndex = matched.index;

    if (startIndex > lastIndex) {
      segments.push({
        type: 'text',
        text: rawPrompt.slice(lastIndex, startIndex),
      });
    }

    const mentionType = rawType.toLowerCase() as PromptMentionKind;
    const index = Number(rawIndex);
    const url = rawUrl.trim();
    const asset = findAssetForPromptMention(mentionType, index, url, assets);

    segments.push({
      type: 'mention',
      mentionType,
      index,
      url,
      label: getPromptMentionLabel(mentionType, index, asset),
      asset,
    });

    lastIndex = startIndex + fullMatch.length;
  }

  if (lastIndex < rawPrompt.length) {
    segments.push({
      type: 'text',
      text: rawPrompt.slice(lastIndex),
    });
  }

  return segments;
}

export function promptSegmentsToPlainText(segments: PromptSegment[]): string {
  return segments.map(segment => (segment.type === 'text' ? segment.text : segment.label)).join('');
}

export function decodePromptMentionsToPlainText(
  rawPrompt: string,
  assets: UploadedAsset[] = []
): string {
  return promptSegmentsToPlainText(parsePromptWithMentions(rawPrompt, assets));
}

export function plainTextToPromptHtml(text: string): string {
  if (!text) return '';

  return text
    .split('\n')
    .map(line => `<p>${line ? escapeHtml(line) : ''}</p>`)
    .join('');
}

export function decodePromptMentionsToHtml(
  rawPrompt: string,
  assets: UploadedAsset[] = []
): string {
  if (!rawPrompt) return '';

  const inlineHtml = parsePromptWithMentions(rawPrompt, assets)
    .map(segment => {
      if (segment.type === 'text') return escapeHtml(segment.text);

      if (!segment.asset) return escapeHtml(segment.label);

      return `<span data-type="mention" data-id="${escapeHtml(
        segment.asset.id
      )}" data-label="${escapeHtml(
        segment.label
      )}" data-mention-suggestion-char="@" class="mention-pill">${escapeHtml(
        segment.label
      )}</span>`;
    })
    .join('');

  return inlineHtml
    .split('\n')
    .map(line => `<p>${line || ''}</p>`)
    .join('');
}
