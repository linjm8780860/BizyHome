'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import iconFailed from '@/assets/images/icon-error.svg';
import ParticleEffect from '@/components/pc/models/ParticleEffect';

export default function LoginFailedPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState('未知错误');

  useEffect(() => {
    const message = searchParams?.get('message');
    if (message) {
      setErrorMessage(message);
    }
  }, [searchParams]);

  const handleBackToLogin = () => {
    router.push('/wap/login');
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gray-950 overflow-hidden">
      {/* 粒子动画效果 - 放置在底层，向上偏移 */}
      <div className="absolute inset-0 z-0" style={{ transform: 'translateY(-25%)' }}>
        <ParticleEffect text="Failed" />
      </div>

      <div className="p-8 rounded-lg shadow-md text-center max-w-md z-10 relative mt-16">
        <h1 className="text-2xl font-bold text-red-600 mb-4">登录失败</h1>
        <Image
          className="w-32 h-32 mx-auto mb-4"
          src={iconFailed}
          alt="登录失败"
          width={128}
          height={128}
        />
        <div className="mb-6 p-4 ">
          <p className="text-gray-200 ">{errorMessage}</p>
        </div>
        <Button
          variant="outline"
          onClick={handleBackToLogin}
          className="px-6 py-2 border border-gray-400 text-white rounded hover:border-gray-200 transition w-full"
        >
          返回登录页
        </Button>
      </div>
    </div>
  );
}
