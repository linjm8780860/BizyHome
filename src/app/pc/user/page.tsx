'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Loader2 } from 'lucide-react';

export default function UserRedirectPage() {
  const router = useRouter();
  const { metadata, isLoading } = useUserStore();

  useEffect(() => {
    if (!isLoading) {
      if (metadata?.id) {
        // 已登录，跳转到自己的个人空间
        router.replace(`/pc/userspace/${metadata.id}`);
      } else {
        // 未登录，跳转到首页打开登录弹窗
        router.replace('/?openLogin=true');
      }
    }
  }, [metadata, isLoading, router]);

  return (
    <div className="flex justify-center items-center min-h-screen bg-[#020617]">
      <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
    </div>
  );
}
