'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
// import Image from 'next/image';
// import { Button } from '@/components/ui/button';
// import iconSuccess from '@/assets/images/icon-succeed.svg';
// import ParticleEffect from '@/components/pc/models/ParticleEffect';

export default function LoginSuccessPage() {
  const router = useRouter();
  // const [countdown, setCountdown] = useState(2);
  // const [previousPage, setPreviousPage] = useState('');
  const toPreviousPage = async () => {
    if (sessionStorage.getItem('previousPage')) {
      location.href = sessionStorage.getItem('previousPage') as string;
    } else {
      location.href = '/';
    }
  };
  useEffect(() => {
    // 倒计时逻辑
    // const timer = setInterval(() => {
    //   setCountdown(prev => Math.max(prev - 1, 0));
    // }, 1000);

    // 设置路由跳转定时器
    const redirectTimer = setTimeout(toPreviousPage, 1);
    // setPreviousPage(sessionStorage.getItem('previousPage') || '/');
    return () => {
      // clearInterval(timer);
      clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gray-950 overflow-hidden">
      {/* 粒子动画效果 - 放置在底层，向上偏移
      <div className="absolute inset-0 z-0" style={{ transform: 'translateY(-25%)' }}>
        <ParticleEffect text="Success" />
      </div>

      <div className="p-8 rounded-lg shadow-md text-center z-10 relative mt-16">
        <h1 className="text-2xl font-bold text-green-600 mb-4">登录成功！</h1>
        <Image
          className="w-32 h-32 mx-auto mb-4"
          src={iconSuccess}
          alt="登录成功"
          width={128}
          height={128}
        />
        <p className="text-gray-200 mb-4">
          即将在 {countdown} 秒后跳转到{previousPage !== '/' ? '上一页' : '首页'}...
        </p>
        <div className="mt-4">
          <Button
            onClick={() => toPreviousPage()}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-400 transition"
          >
            立即前往{previousPage !== '/' ? '' : '首页'}
          </Button>
        </div>
      </div> */}
    </div>
  );
}
