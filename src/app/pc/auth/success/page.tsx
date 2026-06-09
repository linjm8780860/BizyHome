'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginSuccessPage() {
  const router = useRouter();

  const toPreviousPage = () => {
    if (sessionStorage.getItem('previousPage')) {
      location.href = sessionStorage.getItem('previousPage') as string;
    } else {
      location.href = '/';
    }
  };
  useEffect(() => {
    // 设置路由跳转定时器
    const redirectTimer = setTimeout(toPreviousPage, 50);
    return () => {
      clearTimeout(redirectTimer);
    };
  }, [router]);
  return null;
}
