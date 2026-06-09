'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import logo from '@/assets/images/logo.png';

export default function NotFoundPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [countdown, setCountdown] = useState(5);
  const [isMounted, setIsMounted] = useState(false);
  const fromComfy = searchParams?.get('from') === 'comfy';

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setTimeout(() => {
            router.push(fromComfy ? '/pc/workbench' : '/');
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  const handleGoHome = () => {
    router.push('/');
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* 背景装饰效果 */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-violet-600/10 to-transparent rounded-full blur-3xl"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-blue-600/10 to-transparent rounded-full blur-3xl"></div>
      </div>

      {/* 主要内容 */}
      <div className="relative z-10 text-center max-w-md w-full">
        {/* Logo */}
        <div className="mb-8 md:mb-12">
          <Image
            src={logo}
            alt="BizyAir"
            width={120}
            height={36}
            className="mx-auto hover:scale-105 transition-transform duration-300"
          />
        </div>

        {/* 404 数字 */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-6xl md:text-8xl font-bold bg-gradient-to-r from-violet-400 via-purple-500 to-blue-500 bg-clip-text text-transparent animate-pulse">
            404
          </h1>
        </div>

        {/* 错误信息 */}
        <div className="mb-8 md:mb-12">
          <h2 className="text-xl md:text-2xl font-semibold text-slate-200 mb-3 md:mb-4">
            页面未找到
          </h2>
          <p className="text-slate-400 text-sm md:text-base leading-relaxed">
            抱歉，您访问的页面不存在或已被移动
            <br className="hidden md:block" />
            <span className="md:hidden"> </span>
            让我们帮您回到正确的地方
          </p>
        </div>

        {/* 动作按钮 */}
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 mb-8 md:mb-12">
          <button
            onClick={handleGoHome}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white font-medium rounded-full transition-all duration-300 transform hover:scale-105 hover:shadow-lg hover:shadow-violet-500/25"
          >
            返回首页
          </button>
          <button
            onClick={handleGoBack}
            className="flex-1 px-6 py-3 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800/50 font-medium rounded-full transition-all duration-300"
          >
            返回上页
          </button>
        </div>

        {/* 自动跳转倒计时 */}
        <div className="text-center">
          <p className="text-slate-500 text-xs md:text-sm flex items-center justify-center">
            {!isMounted ? (
              '加载中...'
            ) : countdown > 0 ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-2"></span>
                {countdown} 秒后自动{fromComfy ? '返回工作台' : '返回首页'}
              </>
            ) : (
              '正在跳转...'
            )}
          </p>
        </div>
      </div>

      {/* 底部装饰元素 */}
      <div className="absolute bottom-4 md:bottom-8 left-1/2 transform -translate-x-1/2">
        <div className="flex space-x-2">
          <div className="w-2 h-2 bg-violet-500 rounded-full animate-bounce"></div>
          <div
            className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"
            style={{ animationDelay: '0.1s' }}
          ></div>
          <div
            className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
            style={{ animationDelay: '0.2s' }}
          ></div>
        </div>
      </div>

      {/* 快捷导航链接 */}
      <div className="absolute bottom-16 md:bottom-20 left-1/2 transform -translate-x-1/2 w-full max-w-md px-4">
        <div className="text-center">
          <p className="text-slate-600 text-xs mb-2">您可能想要访问：</p>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            <a
              href="/community/app"
              className="text-violet-400 hover:text-violet-300 hover:underline transition-colors"
            >
              社区
            </a>
            <span className="text-slate-700">•</span>
            <a
              href="/pc/workbench"
              className="text-violet-400 hover:text-violet-300 hover:underline transition-colors"
            >
              工作台
            </a>
            <span className="text-slate-700">•</span>
            <a
              href="https://docs.bizyair.cn/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-400 hover:text-violet-300 hover:underline transition-colors"
            >
              文档
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
