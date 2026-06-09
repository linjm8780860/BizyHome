/**
 * 环境配置文件 (ESM 版本)
 * 用于 Node.js 脚本和 Next.js 配置
 */

// 环境配置映射
const envMap = {
  dev: {
    NEXT_PUBLIC_ENV: 'dev',
    // dev 环境默认不设置 API_URL 和 COMFY_URL，让 .env.local 生效
  },
  uat: {
    NEXT_PUBLIC_ENV: 'uat',
    NEXT_PUBLIC_API_URL: 'https://uat-api.bizyair.cn',
    NEXT_PUBLIC_COMFY_URL: 'https://uat87-comfy.bizyair.cn',
  },
  production: {
    NEXT_PUBLIC_ENV: 'production',
    NEXT_PUBLIC_API_URL: 'https://api.bizyair.cn',
    NEXT_PUBLIC_COMFY_URL: 'https://comfy.bizyair.cn',
    CDN_URL: 'https://static.bizyair.cn',
  },
};

/**
 * 获取当前环境配置
 */
export function getEnvConfig() {
  const platform = process.env.PLATFORM || 'pc';
  const env = process.env.ENV || 'dev';
  const isMaintenance = process.env.MAINTENANCE === 'true';

  // 获取基础环境配置
  const baseConfig = envMap[env] || envMap.dev;

  // 组合最终配置
  const config = {
    ...baseConfig,
    NEXT_PUBLIC_PLATFORM: platform,
    NEXT_PUBLIC_ENV: env,
  };

  // 如果是维护模式，添加维护标志
  if (isMaintenance) {
    config.NEXT_PUBLIC_MAINTENANCE_MODE = 'true';
  }

  // CDN_URL 处理（仅 production 环境需要）
  if (env === 'production' && !config.CDN_URL) {
    config.CDN_URL = 'https://static.bizyair.cn';
  }

  return config;
}

/**
 * 获取所有环境变量（用于注入到 Next.js）
 */
export function getAllEnvVars() {
  const config = getEnvConfig();
  const result = {};

  // 只导出定义了的环境变量
  Object.entries(config).forEach(([key, value]) => {
    if (value !== undefined) {
      result[key] = value;
    }
  });

  return result;
}
