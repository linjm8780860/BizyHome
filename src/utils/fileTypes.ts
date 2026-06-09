export const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov'];

export const AUDIO_EXTENSIONS = [
  '.flac',
  '.alac',
  '.m4a',
  '.ape',
  '.mp3',
  '.aac',
  '.ogg',
  '.wma',
  '.opus',
  '.wav',
  '.aiff',
  '.aif',
  '.mid',
  '.midi',
];

export const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.heic', '.heif'];

export const MODEL_EXTENSIONS = ['.glb', '.gltf'];

export const FILE_EXTENSIONS = [
  '.txt',
  '.md',
  '.json',
  '.csv',
  '.pdf',
  '.docx',
  '.zip',
  '.rar',
  '.7z',
];

const getExt = (val: string = '') => {
  const cleaned = val.split('?')[0].split('#')[0];
  if (cleaned.startsWith('.')) return cleaned.toLowerCase();
  const match = cleaned.match(/\.([^./]+)$/);
  return match ? '.' + match[1].toLowerCase() : '';
};

export const isAudioFile = (val: string = '') => AUDIO_EXTENSIONS.includes(getExt(val));
export const isVideoFile = (val: string = '') => VIDEO_EXTENSIONS.includes(getExt(val));
export const isImageFile = (val: string = '') => IMAGE_EXTENSIONS.includes(getExt(val));
export const isFileExt = (val: string = '') => FILE_EXTENSIONS.includes(getExt(val));
export const isModelFile = (val: string = '') => MODEL_EXTENSIONS.includes(getExt(val));
