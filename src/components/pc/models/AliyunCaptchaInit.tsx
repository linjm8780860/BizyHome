'use client';

import { useEffect } from 'react';
import Script from 'next/script';

/**
 * 阿里云验证码初始化组件
 * 在 layout 中引入，用于加载阿里云验证码脚本和全局配置
 */
export default function AliyunCaptchaInit() {
  useEffect(() => {
    if (typeof globalThis.window !== 'undefined') {
      (globalThis as any).AliyunCaptchaConfig = {
        // 地区：cn（中国内地）或 sgp（新加坡）
        region: process.env.NEXT_PUBLIC_ALIYUN_CAPTCHA_REGION || 'cn',
        // 身份标（Prefix），控制台获取；支持环境变量覆盖
        prefix: process.env.NEXT_PUBLIC_ALIYUN_CAPTCHA_PREFIX || '1irh9f',
      };
    }
  }, []);

  return (
    <Script
      src="https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js"
      strategy="beforeInteractive"
      onLoad={() => {
        console.log('阿里云验证码脚本加载成功');
      }}
      onError={e => {
        console.error('阿里云验证码脚本加载失败', e);
      }}
    />
  );
}
