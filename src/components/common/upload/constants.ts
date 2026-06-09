export const RETRY_INTERVALS = {
  FIRST: 5000,
  SECOND: 10000,
  THIRD: 30000,
};

export const MAX_RETRY_COUNT = 3;

export const CREDENTIAL_SAFETY_BUFFER = 5 * 60 * 1000;

export const MULTIPART_UPLOAD_CONFIG = {
  PARALLEL: 2,
  PART_SIZE: 5 * 1024 * 1024,
};

export const DEFAULT_ALLOWED_EXTENSIONS =
  '.safetensors, .pth, .bin, .pt, .ckpt, .gguf, .sft, .onnx';

export const IMAGE_ACCEPT_WITHOUT_SVG = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/avif',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.bmp',
  '.avif',
].join(',');

export const STORAGE_KEY_PREFIX = 'upload_state_';
