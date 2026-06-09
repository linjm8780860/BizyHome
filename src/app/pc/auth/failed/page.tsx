'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import iconFailed from '@/assets/images/icon-error.svg';

export default function LoginFailedPage() {
  // const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState('未知错误');

  useEffect(() => {
    const message = searchParams?.get('message');
    if (message) {
      setErrorMessage(message);
    }
  }, [searchParams]);

  const closeWindow = () => {
    window.close();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-950">
      <div className="p-8 rounded-lg shadow-md text-center max-w-md">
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
          onClick={closeWindow}
          className="px-6 py-2 border border-gray-400 text-white rounded hover:border-gray-200 transition w-full"
        >
          关闭
        </Button>
      </div>
    </div>
  );
}
