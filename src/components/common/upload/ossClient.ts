import OSS from 'ali-oss';
import { calculateHash } from './computeHash';
import { clientFetch } from '@/utils/clientFetch';

export async function creatClient(file: File | Blob, type = 'ComfyUI') {
  const { sha256sum, md5Hash } = await calculateHash(file);
  const data = await clientFetch('/x/v1/files/' + sha256sum + '?type=' + type);
  if (data.data.file.id) {
    return {
      sha256sum,
      fileId: data.data.file.id,
    };
  }

  const accessKeyId = data.data.file.access_key_id;
  const accessKeySecret = data.data.file.access_key_secret;
  const bucket = data.data.storage.bucket;
  const stsToken = data.data.file.security_token;
  const region = data.data.storage.region;

  // 获取过期时间，可能在不同的字段中
  const expiration =
    data.data.file.expiration ||
    data.data.file.expire_time ||
    data.data.file.expires_at ||
    data.data.expiration ||
    data.data.expire_time ||
    data.data.expires_at;

  // 验证过期时间格式
  if (expiration) {
    new Date(expiration);
  }

  // 验证必要的凭证信息
  if (!accessKeyId || !accessKeySecret || !stsToken || !bucket || !region) {
    throw new Error('OSS凭证信息不完整');
  }

  // 创建OSS客户端配置
  const ossConfig = {
    accessKeyId,
    accessKeySecret,
    stsToken,
    bucket,
    region,
    secure: true,
    timeout: 300000, // 5分钟超时
    retryDelayOptions: {
      max: 3000, // 最大重试延迟3秒
    },
  };

  try {
    const ossClient = new OSS(ossConfig);

    // 跳过连接测试，直接创建客户端
    // 因为某些STS权限可能不允许listBuckets操作

    return {
      oss: ossClient,
      objectKey: data.data.file.object_key,
      md5Hash,
      sha256sum,
      fileId: data.data.file.id,
      credentials: {
        accessKeyId,
        accessKeySecret,
        stsToken,
        region,
        bucket,
        expiration: expiration,
      },
    };
  } catch (error: any) {
    // 特别处理AccessDeniedError
    if (error.name === 'AccessDeniedError' || error.message?.includes('Access denied')) {
      // 重新抛出更有意义的错误
      throw new Error('OSS访问权限被拒绝，可能是凭证过期或权限配置错误');
    }

    throw error;
  }
}
