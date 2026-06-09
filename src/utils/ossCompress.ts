import { getVideoSnapshotUrl } from './utils';

/**
 * playground的lit，不同选择比例图片返回不同的 OSS 缩略图参数后缀
 * - 9:16   x-oss-process=image/resize,w_770,m_lfit/format,webp/quality,q_85
 * - 16:9   x-oss-process=image/resize,w_570,m_lfit/format,webp/quality,q_85
 * - 3:4、2:3、3:2、4:3、9:21 、21:9    x-oss-process=image/resize,w_540,m_lfit/format,webp/quality,q_85
 * - 1:1      x-oss-process=image/resize,w_330,m_lfit/format,webp/quality,q_85
 *
 * @param url 完整的 OSS 资源 URL
 * @param ratio 比例，例如 '16:9', '1:1' 等
 * @returns 拼接后缀的 URL
 */
export const getOssThumbUrl = (url: string, ratio?: string): string => {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;
  const isVid = url
    .split('?')[0]
    .toLowerCase()
    .match(/\.(mp4|webm|avi|mov)$/i);
  if (isVid) return getVideoSnapshotUrl(url);

  // 如果已经是带有 oss 处理参数的情况，避免重复覆盖
  if (url.includes('x-oss-process')) return url;

  let resizeParam = 'w_330'; // 默认 1:1 等比例的宽度

  switch (ratio) {
    case '9:16':
      resizeParam = 'w_770';
      break;
    case '16:9':
      resizeParam = 'w_570';
      break;
    case '3:4':
    case '2:3':
    case '3:2':
    case '4:3':
    case '9:21':
    case '21:9':
      resizeParam = 'w_540';
      break;
    case '1:1':
    default:
      resizeParam = 'w_330';
      break;
  }

  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}x-oss-process=image/resize,${resizeParam},m_lfit/format,webp/quality,q_85`;
};
