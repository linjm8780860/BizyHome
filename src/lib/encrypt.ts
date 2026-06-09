// utils/rsa.js
import JSEncrypt from 'jsencrypt';

// 从环境变量获取公钥
const publicKey =
  process.env.RSA_PUBLIC_KEY ||
  `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuROqSPqhJlpv5R1wDl2s
GuyA59Hf1y+VLR0w3cCyM6/WEQ4b+TBFfM5HeCLc2YVDybc0ZJxsEqCXKpTweMlQ
g063ECK4961icF3xL8DRfXkwpUFJCfG24tLdXwWK3CJDb4RqGSyZm2F0mE/kqMpi
dsoJrXy24B4iSJrk5DGRSL1dChiLvuvNNWPtdDHylormBxz2f8ePvvO8v/qsN+Xp
xt7YirqWe5P2VavqMv66H7tItcZjLMIFF2kV8rYF94tk6/jL/Hb7gG7ujG2p5ikG
+sNhrzn0TsWdh97S6F9kTC5D1IkMTXEhedXN1CQ4Z35TvIHxU1DBiax8t8mq/lF3
rwIDAQAB
-----END PUBLIC KEY-----`;

/**
 * 前端RSA加密函数，添加24小时有效期
 * @param message - 要加密的消息
 * @returns 加密后的消息或null
 */
const encrypt = (message: string): string | null => {
  try {
    // 添加时间戳和原始消息
    const dataWithExpiry = JSON.stringify({
      data: message,
      timestamp: Date.now(),
      expiresIn: 30 * 24 * 60 * 60 * 1000, // 30 * 24小时（毫秒）
    });

    const encryptor = new JSEncrypt();
    encryptor.setPublicKey(publicKey);
    const encrypted = encryptor.encrypt(dataWithExpiry);
    if (!encrypted) {
      throw new Error('加密结果为空');
    }
    return encrypted;
  } catch (error) {
    console.error('加密失败:', error);
    return null;
  }
};

export { encrypt };
