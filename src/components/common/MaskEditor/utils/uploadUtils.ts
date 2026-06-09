import { commitInputResourceWebapp } from '@/utils/commitInputResource';

/**
 * 将 Canvas 的 dataURL 转换为 Blob
 */
export const dataURLToBlob = (dataURL: string): Blob => {
  const parts = dataURL.split(';base64,');
  const contentType = parts[0].split(':')[1];
  const byteString = atob(parts[1]);
  const arrayBuffer = new ArrayBuffer(byteString.length);
  const uint8Array = new Uint8Array(arrayBuffer);
  for (let i = 0; i < byteString.length; i++) {
    uint8Array[i] = byteString.charCodeAt(i);
  }
  return new Blob([arrayBuffer], { type: contentType });
};

/**
 * 创建上传用的 FormData
 * @param blob 图像 Blob
 * @param filename 文件名
 * @param originalImageRef 原始图像引用信息（可选，用于 mask 上传）
 */
export const createFormData = (
  blob: Blob,
  filename: string,
  originalImageRef?: {
    filename: string;
    subfolder: string;
    type: string;
  }
): FormData => {
  const formData = new FormData();
  formData.append('image', blob, filename);

  if (originalImageRef) {
    formData.append('original_ref', JSON.stringify(originalImageRef));
  }

  formData.append('type', 'input');
  formData.append('subfolder', 'clipspace');

  return formData;
};

/**
 * 上传图像到后端 /api/special/upload-image
 */
export const uploadImageToBackend = async (formData: FormData): Promise<string> => {
  // 不需要手动添加 Authorization，cookie 会自动发送
  const response = await fetch('/api/special/upload-image', {
    method: 'POST',
    // 不需要设置 headers，浏览器会自动带上 cookie
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.message || errorData.error || `上传失败: ${response.status}`;
    throw new Error(errorMessage);
  }

  const result = await response.json();
  if (!result.success) {
    const errorMessage = result.message || result.error || '上传失败';
    throw new Error(errorMessage);
  }

  const url = result.data.url;
  if (formData.get('type') === 'input') {
    console.log('result.data.ObjectKey', result);
    commitInputResourceWebapp(result.data.object_key, 'webapp', result.data.name);
  }
  return url;
};

/**
 * 上传遮罩到后端 /api/special/upload-mask
 */
export const uploadMaskToBackend = async (formData: FormData): Promise<string> => {
  // 不需要手动添加 Authorization，cookie 会自动发送
  const response = await fetch('/api/special/upload-mask', {
    method: 'POST',
    // 不需要设置 headers，浏览器会自动带上 cookie
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.message || errorData.error || `上传遮罩失败: ${response.status}`;
    throw new Error(errorMessage);
  }

  const result = await response.json();
  if (!result.success) {
    const errorMessage = result.message || result.error || '上传遮罩失败';
    throw new Error(errorMessage);
  }

  const url = result.data.url;
  if (formData.get('type') === 'input') {
    commitInputResourceWebapp(result.data.object_key, 'webapp', result.data.name);
  }
  return url;
};

/**
 * 处理 mask canvas：反转 alpha 并清除 RGB
 */
export const processMaskCanvas = (maskCanvas: HTMLCanvasElement): HTMLCanvasElement => {
  const processedCanvas = document.createElement('canvas');
  processedCanvas.width = maskCanvas.width;
  processedCanvas.height = maskCanvas.height;

  const ctx = processedCanvas.getContext('2d', { willReadFrequently: true })!;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true })!;

  // 获取 mask 数据
  const maskImageData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
  const maskData = maskImageData.data;

  // 反转 alpha + 清除 RGB（与 ComfyUI 相同的处理）
  for (let i = 0; i < maskData.length; i += 4) {
    const alpha = maskData[i + 3];
    maskData[i] = 0; // R
    maskData[i + 1] = 0; // G
    maskData[i + 2] = 0; // B
    maskData[i + 3] = 255 - alpha; // 反转 alpha
  }

  ctx.putImageData(maskImageData, 0, 0);
  return processedCanvas;
};

/**
 * 合并 imgCanvas 和 rgbCanvas（仅 RGB 合并）
 */
export const combineImageAndPaint = (
  imgCanvas: HTMLCanvasElement,
  rgbCanvas: HTMLCanvasElement
): HTMLCanvasElement => {
  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = imgCanvas.width;
  resultCanvas.height = imgCanvas.height;

  const ctx = resultCanvas.getContext('2d')!;

  // 先绘制基础图像
  ctx.drawImage(imgCanvas, 0, 0);

  // 叠加绘画层
  ctx.drawImage(rgbCanvas, 0, 0);

  return resultCanvas;
};

/**
 * 通过后端合并图像和遮罩的核心函数
 *
 * 流程：
 * 1. 将 imgCanvas + rgbCanvas 合并为 paintedImageCanvas（仅 RGB 合并）
 * 2. 将 paintedImageCanvas 转为 PNG 并上传到 /upload/image，获得 URL1
 * 3. 处理 maskCanvas：反转 alpha、清除 RGB
 * 4. 将处理后的 maskCanvas 上传到 /upload/mask，同时在 FormData 中指定 original_ref 为 URL1
 * 5. 后端返回最终合并结果的 URL
 *
 * @param imgCanvas 基础图像 canvas
 * @param maskCanvas 遮罩 canvas
 * @param rgbCanvas 绘制层 canvas（可选）
 * @returns 最终合并后的图像 URL
 */
export const combineImageAndMaskViaBackend = async (
  imgCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
  rgbCanvas?: HTMLCanvasElement
): Promise<string> => {
  try {
    // 步骤 1: 合并 imgCanvas + rgbCanvas
    let paintedImageCanvas: HTMLCanvasElement;
    if (rgbCanvas) {
      paintedImageCanvas = combineImageAndPaint(imgCanvas, rgbCanvas);
    } else {
      paintedImageCanvas = imgCanvas;
    }

    // 步骤 2: 上传合并后的 RGB 图像，并获取完整 OSS URL
    const timestamp = Date.now();
    const paintedImageFilename = `clipspace-painted-${timestamp}.png`;
    const paintedImageBlob = dataURLToBlob(paintedImageCanvas.toDataURL('image/png'));
    const paintedImageFormData = createFormData(paintedImageBlob, paintedImageFilename);

    // 保存返回的完整 OSS URL，用于后续 mask 上传
    const paintedImageOssUrl = await uploadImageToBackend(paintedImageFormData);

    // 步骤 3: 处理 maskCanvas（反转 alpha、清除 RGB）
    const processedMaskCanvas = processMaskCanvas(maskCanvas);

    // 步骤 4: 上传 mask，直接使用完整 OSS URL
    // 后端会识别 filename 是完整 URL 并直接使用，不再依赖 CLIPSPACE_TO_OSS_MAPPING 缓存
    // 这样可以避免分布式系统中的缓存不一致问题
    const maskFilename = `clipspace-painted-masked-${timestamp}.png`;
    const maskBlob = dataURLToBlob(processedMaskCanvas.toDataURL('image/png'));
    const maskFormData = createFormData(maskBlob, maskFilename, {
      filename: paintedImageOssUrl, // 使用完整 OSS URL，后端可直接下载
      subfolder: '', // 清空 subfolder，不再使用 clipspace 缓存机制
      type: 'input',
    });

    // 步骤 5: 获取最终合并结果
    const finalUrl = await uploadMaskToBackend(maskFormData);

    return finalUrl;
  } catch (error) {
    console.error('通过后端合并图像和遮罩失败:', error);
    throw error;
  }
};
