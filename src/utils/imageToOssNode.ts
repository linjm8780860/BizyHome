import OSS from 'ali-oss';
import { createMD5 } from 'hash-wasm';
import sharp from 'sharp';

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

/**
 * 获取上传 Token
 * @param filename 文件名
 * @param fileType 文件类型
 * @param authToken 认证 token
 * @returns 上传配置信息
 */
async function getUploadToken(
  filename: string,
  fileType: string = 'image',
  authToken?: string
): Promise<any> {
  const apiHost = process.env.NEXT_PUBLIC_API_HOST || 'https://bizyair.cn/api';
  const url = `${apiHost}/x/v1/upload/token?file_name=${encodeURIComponent(filename)}&file_type=${fileType}`;

  const headers: any = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Failed to get upload token: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (data.code !== 20000 && data.code !== 200) {
    throw new Error(data.message || 'Failed to get upload token');
  }

  return data;
}

/**
 * Node.js 版本的图片上传到 OSS
 * @param file 文件 Buffer 或 File 对象
 * @param filename 文件名
 * @param fileType 文件类型
 * @param authToken 认证 token（可选）
 * @param onProgress 上传进度回调（可选）
 * @returns 上传结果
 */
export async function imageToOssNode(
  file: Buffer | File,
  filename: string,
  fileType: string = 'image',
  authToken?: string,
  onProgress?: (progress: number) => void
): Promise<{
  url: string;
  ossTokenFile: any;
  ossTokenStorage: any;
  md5Hash: string;
}> {
  // 清理文件名，避免特殊字符导致OSS上传问题
  const sanitizedFilename = sanitizeFilename(filename);

  // 获取上传 token
  const data = await getUploadToken(sanitizedFilename, fileType, authToken);

  // 创建 OSS 客户端
  const client = new OSS({
    accessKeyId: data.data.file.access_key_id,
    accessKeySecret: data.data.file.access_key_secret,
    stsToken: data.data.file.security_token,
    bucket: data.data.storage.bucket,
    region: data.data.storage.region,
    secure: true,
  });

  // 转换 File 对象为 Buffer（如果需要）
  let buffer: Buffer;
  if (Buffer.isBuffer(file)) {
    buffer = file;
  } else if (file instanceof File) {
    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  } else {
    throw new Error('Invalid file type. Expected Buffer or File.');
  }

  // 使用 multipartUpload 支持进度回调
  const res = await client.multipartUpload(data.data.file.object_key, buffer, {
    progress: (p: number) => {
      if (onProgress) {
        onProgress(p);
      }
    },
  });

  // 计算 MD5
  const md5Hasher = await createMD5();
  md5Hasher.init();
  md5Hasher.update(new Uint8Array(buffer));
  const md5 = md5Hasher.digest();

  const md5Hash = Buffer.from(md5.match(/.{2}/g)!.map(byte => parseInt(byte, 16))).toString(
    'base64'
  );

  return {
    url: (res.res as any).requestUrls[0].split('?')[0], // 获取不带参数的URL
    ossTokenFile: data.data.file,
    ossTokenStorage: data.data.storage,
    md5Hash,
  };
}

/**
 * 从 FormData 中提取文件并上传到 OSS
 * @param formData FormData 对象
 * @param authToken 认证 token（可选）
 * @returns 上传结果
 */
export async function uploadFormDataToOss(
  formData: FormData,
  authToken?: string
): Promise<{
  name: string;
  subfolder: string;
  type: string;
  object_key: string;
}> {
  const file = formData.get('image') as File;
  const type = (formData.get('type') as string) || 'inputs';

  if (!file || !(file instanceof File)) {
    throw new Error('未找到文件或文件格式错误');
  }

  const result = await imageToOssNode(file, file.name, 'inputs', authToken);

  return {
    name: result.url,
    subfolder: '',
    type: type,
    object_key: result.ossTokenFile.object_key,
  };
}

/**
 * 处理 mask 上传：将 mask 的 alpha 通道应用到原始图片
 * @param formData FormData 对象
 * @param authToken 认证 token（可选）
 * @returns 上传结果
 */
export async function uploadMaskToOss(
  formData: FormData,
  authToken?: string
): Promise<{
  name: string;
  subfolder: string;
  type: string;
  object_key: string;
}> {
  const maskFile = formData.get('image') as File;
  const type = (formData.get('type') as string) || 'input';
  const originalRefStr = formData.get('original_ref') as string;

  if (!maskFile || !(maskFile instanceof File)) {
    throw new Error('未找到文件或文件格式错误');
  }

  // 如果没有 original_ref，直接上传 mask
  if (!originalRefStr) {
    const result = await imageToOssNode(maskFile, maskFile.name, 'inputs', authToken);
    return {
      name: result.url,
      subfolder: '',
      type: type,
      object_key: result.ossTokenFile.object_key,
    };
  }

  try {
    const originalRef = JSON.parse(originalRefStr);
    const originalFilename = originalRef.filename;
    const originalSubfolder = originalRef.subfolder || '';

    if (!originalFilename) {
      throw new Error('No filename in original_ref');
    }

    // 检查是否是远程 URL
    let originalUrl: string | null = null;
    if (originalSubfolder.includes('http')) {
      originalUrl = `${decodeURIComponent(originalSubfolder)}/${originalFilename}`;
    } else if (originalFilename.startsWith('http://') || originalFilename.startsWith('https://')) {
      originalUrl = originalFilename;
    }

    // 如果是本地文件，直接上传 mask
    if (!originalUrl) {
      const result = await imageToOssNode(maskFile, maskFile.name, 'inputs', authToken);
      return {
        name: result.url,
        subfolder: '',
        type: type,
        object_key: result.ossTokenFile.object_key,
      };
    }

    // 下载原始图片
    const originalResponse = await fetch(originalUrl);
    if (!originalResponse.ok) {
      throw new Error(`Failed to download original image: ${originalResponse.status}`);
    }
    const originalBuffer = Buffer.from(await originalResponse.arrayBuffer());

    // 读取 mask 文件
    const maskBuffer = Buffer.from(await maskFile.arrayBuffer());

    // 使用 sharp 处理图片：将 mask 的 alpha 通道应用到原始图片
    const mergedBuffer = await applyMaskToImageSharp(originalBuffer, maskBuffer);

    // 上传合并后的图片
    const mergedFilename = `clipspace-mask-${Date.now()}.png`;
    const result = await imageToOssNode(mergedBuffer, mergedFilename, 'inputs', authToken);

    return {
      name: result.url,
      subfolder: '',
      type: type,
      object_key: result.ossTokenFile.object_key,
    };
  } catch {
    // 失败时直接上传原始 mask
    const result = await imageToOssNode(maskFile, maskFile.name, 'inputs', authToken);
    return {
      name: result.url,
      subfolder: '',
      type: type,
      object_key: result.ossTokenFile.object_key,
    };
  }
}

/**
 * 使用 sharp 将 mask 的 alpha 通道应用到原始图片
 * @param originalBuffer 原始图片 Buffer
 * @param maskBuffer mask 图片 Buffer
 * @returns 合并后的图片 Buffer
 */
async function applyMaskToImageSharp(originalBuffer: Buffer, maskBuffer: Buffer): Promise<Buffer> {
  // 读取原始图片和 mask 图片
  const original = sharp(originalBuffer).ensureAlpha();
  const mask = sharp(maskBuffer).ensureAlpha();

  // 获取图片元数据
  const originalMeta = await original.metadata();
  const maskMeta = await mask.metadata();

  // 确保 mask 与原始图片尺寸一致
  let processedMask = mask;
  if (maskMeta.width !== originalMeta.width || maskMeta.height !== originalMeta.height) {
    processedMask = mask.resize(originalMeta.width, originalMeta.height);
  }

  // 提取原始图片的 RGB 通道和 mask 的 alpha 通道
  const originalRaw = await original.raw().toBuffer({ resolveWithObject: true });
  const maskRaw = await processedMask.raw().toBuffer({ resolveWithObject: true });

  const { data: originalData, info: originalInfo } = originalRaw;
  const { data: maskData } = maskRaw;

  // 创建新的图片数据，将 mask 的 alpha 通道复制到原始图片
  const channels = originalInfo.channels;
  const pixelCount = originalInfo.width * originalInfo.height;

  for (let i = 0; i < pixelCount; i++) {
    const pixelIndex = i * channels;
    // 复制 mask 的 alpha 通道到原始图片的 alpha 通道
    // mask 的 alpha 通道在第 4 个位置 (index 3)
    if (channels >= 4) {
      originalData[pixelIndex + 3] = maskData[pixelIndex + 3];
    }
  }

  // 转换回 PNG
  return sharp(originalData, {
    raw: {
      width: originalInfo.width,
      height: originalInfo.height,
      channels: channels,
    },
  })
    .png({ compressionLevel: 4 })
    .toBuffer();
}
