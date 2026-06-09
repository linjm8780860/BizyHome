'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import logo from '@/assets/images/logo.png';

export default function PcOnlyTipPage() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(6);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setTimeout(() => {
            router.push('/');
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-violet-600/10 to-transparent rounded-full blur-3xl"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-blue-600/10 to-transparent rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 text-center max-w-md w-full">
        <div className="mb-8 md:mb-12">
          <Image src={logo} alt="BizyAir" width={120} height={36} className="mx-auto" />
        </div>

        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-200">
            当前页面仅支持在 PC 端查看
          </h1>
        </div>

        <p className="text-slate-400 text-sm md:text-base leading-relaxed mb-6">
          您正在访问的页面功能较复杂，暂未适配移动端。
          <br className="hidden md:block" />
          请在电脑上打开以获得更好的使用体验。
        </p>

        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 mb-8 md:mb-12">
          <button
            onClick={() => router.push('/')}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-violet-600 to-blue-600 text-white font-medium rounded-full"
          >
            回到首页
          </button>
          <button
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back();
              } else {
                router.push('/');
              }
            }}
            className="flex-1 px-6 py-3 border border-slate-700 text-slate-300 rounded-full text-center"
          >
            返回上一页
          </button>
        </div>

        <div className="text-center">
          <p className="text-slate-500 text-xs md:text-sm flex items-center justify-center">
            {!isMounted
              ? '加载中...'
              : countdown > 0
                ? `${countdown} 秒后自动返回首页`
                : '正在跳转...'}
          </p>
        </div>
      </div>
    </div>
  );
}
