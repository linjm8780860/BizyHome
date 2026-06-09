import { CallLogDetail, ComfyOutput, isTrdOutputsShape, TrdOutputs } from '@/types/callLog';

export type ResultMediaType = 'image' | 'video' | 'audio' | 'text';

export interface ResultMediaEntry {
  type: ResultMediaType;
  url: string;
}

/** 可远程拉取的文本地址；否则视为内联文本（如 TRD outputs.texts） */
export function isFetchableTextSource(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  if (/^https?:\/\//i.test(s)) return true;
  if (/^blob:/i.test(s)) return true;
  if (/^data:/i.test(s)) return true;
  if (/^\/\//.test(s)) return true;
  return false;
}

export function inferMediaEntryFromUrl(url: string): ResultMediaEntry {
  const path = url.split('?')[0].toLowerCase();
  if (/\.(mp4|wmv|avi|mov)$/.test(path)) return { type: 'video', url };
  if (/\.(wav|mp3|flac|ogg|m4a)$/.test(path)) return { type: 'audio', url };
  if (/\.(txt|json|log|md|csv)$/.test(path)) return { type: 'text', url };
  if (/\.(webp|png|jpe?g|gif|bmp|svg)$/.test(path)) return { type: 'image', url };
  if (isFetchableTextSource(url)) return { type: 'text', url };
  return { type: 'text', url };
}

const nonEmptyStrings = (arr: unknown): string[] => {
  if (!Array.isArray(arr)) return [];
  return arr.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
};

function buildFromTrdOutputs(outputs: TrdOutputs): ResultMediaEntry[] {
  return [
    ...nonEmptyStrings(outputs.images).map(url => ({ type: 'image' as const, url })),
    ...nonEmptyStrings(outputs.videos).map(url => ({ type: 'video' as const, url })),
    ...nonEmptyStrings(outputs.audios).map(url => ({ type: 'audio' as const, url })),
    ...nonEmptyStrings(outputs.texts).map(text =>
      isFetchableTextSource(text)
        ? inferMediaEntryFromUrl(text)
        : { type: 'text' as const, url: text }
    ),
  ];
}

function buildFromComfyOutputs(list: ComfyOutput[]): ResultMediaEntry[] {
  return list
    .filter((o: ComfyOutput) => o.error_type === 'NOT_ERROR' && o.object_url?.trim())
    .map((output: ComfyOutput) => {
      const url = output.object_url.trim();
      const ext = output.output_ext?.toLowerCase() || '';
      const isVideo = ['.mp4', '.wmv', '.avi', '.mov'].includes(ext);
      const isAudio = ['.wav', '.mp3', '.flac', '.ogg', '.m4a'].includes(ext);
      const isText = ['.txt', '.json', '.log', '.md', '.csv'].includes(ext);

      let type: ResultMediaType = 'image';
      if (isVideo) type = 'video';
      else if (isAudio) type = 'audio';
      else if (isText) type = 'text';

      return { type, url };
    });
}

/** 统一构建生成结果列表（TRD / Comfy 与 comfy_task 详情页展示一致） */
export function buildCallLogResultMediaEntries(detail: CallLogDetail): ResultMediaEntry[] {
  const outputs = detail.poll_result?.outputs;

  if (isTrdOutputsShape(outputs)) {
    return buildFromTrdOutputs(outputs);
  }

  if (Array.isArray(outputs)) {
    return buildFromComfyOutputs(outputs);
  }

  return [];
}
