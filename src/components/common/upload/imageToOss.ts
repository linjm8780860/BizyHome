import OSS from 'ali-oss';
import { clientFetch } from '@/utils/clientFetch';
import { createMD5 } from 'hash-wasm';

/**
 * 清理文件名，移除或替换可能导致OSS上传问题的特殊字符
 * @param filename 原始文件名
 * @returns 清理后的文件名
 */
export function sanitizeFilename(filename: string): string {
  // 移除或替换可能导致问题的特殊字符
  return filename
    .replaceAll(/[#%&+=\s]/g, '_') // 替换 # % & + = 和空格为下划线
    .replaceAll(/[<>:"/\\|?*]/g, '_') // 替换其他特殊字符为下划线
    .replaceAll(/_+/g, '_') // 将多个连续下划线替换为单个下划线
    .replaceAll(/^_/g, '')
    .replaceAll(/_$/g, ''); // 移除开头和结尾的下划线
}
export function base64ToFile(base64: string, filename: string, mimeType: any): File {
  const byteCharacters = atob(base64.split(',')[1]);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.codePointAt(i) || 0;
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType || base64.split(':')[1].split(';')[0] });
  return new File([blob], filename, { type: blob.type });
}
export const formatToWebp = async (file: File): Promise<{ file: File; base64: string }> => {
  try {
    // 使用 createImageBitmap 直接处理文件
    // 使用优化选项：不进行颜色空间转换和预乘，减少处理时间
    const imageBitmap = await createImageBitmap(file, {
      imageOrientation: 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    });

    // 创建 canvas 并绘制
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {
      // 使用硬件加速的渲染上下文
      willReadFrequently: false,
      alpha: true,
    });

    if (!ctx) {
      imageBitmap.close();
      throw new Error('无法创建 Canvas 上下文');
    }

    canvas.width = imageBitmap.width;
    canvas.height = imageBitmap.height;

    // 直接绘制 ImageBitmap，比绘制 Image 对象更快
    ctx.drawImage(imageBitmap, 0, 0);

    // 释放 ImageBitmap 资源
    imageBitmap.close();

    const webpBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        blob => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('WebP 转换失败'));
          }
        },
        'image/webp',
        0.92
      );
    });

    // 从 Blob 创建 File
    const webpFile = new File([webpBlob], `${sanitizeFilename(file.name)}.webp`, {
      type: 'image/webp',
    });

    // 使用 FileReader 从 Blob 读取 base64
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Base64 转换失败'));
      reader.readAsDataURL(webpBlob);
    });

    return {
      file: webpFile,
      base64,
    };
  } catch (error) {
    console.error('WebP 转换失败:', error);
    throw new Error('图片格式转换失败，请重试');
  }
};

export async function imageToOss(
  file: File,
  fileType?: string,
  onProgress?: (progress: number) => void
) {
  // 清理文件名，避免特殊字符导致OSS上传问题
  const sanitizedFilename = sanitizeFilename(file.name);
  const data = await clientFetch(
    `/x/v1/upload/token?file_name=${encodeURIComponent(sanitizedFilename)}&file_type=${fileType}`
  );
  const client = new OSS({
    accessKeyId: data.data.file.access_key_id,
    accessKeySecret: data.data.file.access_key_secret,
    stsToken: data.data.file.security_token,
    bucket: data.data.storage.bucket,
    region: data.data.storage.region,
    secure: true,
  });

  // 使用 multipartUpload 支持进度回调
  const res = await client.multipartUpload(data.data.file.object_key, file, {
    progress: (p: number) => {
      console.log('OSS上传进度回调:', p);
      if (onProgress) {
        onProgress(p);
      }
    },
  });

  const md5Hasher = await createMD5();
  md5Hasher.init();
  const buffer = await file.arrayBuffer();
  md5Hasher.update(new Uint8Array(buffer));
  const md5 = md5Hasher.digest();

  const md5Hash = btoa(
    String.fromCharCode(...new Uint8Array(md5.match(/.{2}/g)!.map(byte => parseInt(byte, 16))))
  );
  return {
    url: (res.res as any).requestUrls[0].split('?')[0], // 获取不带参数的URL
    ossTokenFile: data.data.file,
    ossTokenStorage: data.data.storage,
    md5Hash,
  };
}
