'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { Input } from '@/components/ui/input';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';

export default function TesterPage() {
  const router = useRouter();
  const { fetchUserMetadata, isLoading } = useUserStore();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUserPermission = async () => {
      try {
        // 获取用户元数据
        const userData = await fetchUserMetadata();

        // 检查用户是否有 online_tester 权限
        if (!userData || !userData.online_tester) {
          // 没有权限，跳转到 404 页面
          router.push('/not-found');
          return;
        }

        // 有权限，显示页面
        setIsChecking(false);
      } catch (error) {
        console.error('检查用户权限失败:', error);
        // 出错时也跳转到 404 页面
        router.push('/not-found');
      }
    };

    checkUserPermission();
  }, [fetchUserMetadata, router]);

  // 如果正在检查权限或加载中，不显示任何内容
  if (isChecking || isLoading) {
    return null;
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Enter') {
      fetch('/api/special/plugin_tmp_token', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${event.currentTarget.value}`,
        },
      })
        .then(e => {
          return e.json();
        })
        .then(async e => {
          const res = await clientFetch('/x/v1/auth/plugin_tmp_token_auth', {
            method: 'POST',
            body: { tmp_auth: e.data.token },
            credentials: 'omit',
          });
          Cookies.set('auth_token', res.data.token as string, {
            expires: 30,
          });
          setTimeout(() => {
            router.push('/');
          }, 600);
        });
    }
  }

  // 如果用户有权限，显示正常内容
  return (
    <div className="h-screen flex items-center justify-center">
      <Input
        type="text"
        className="w-[800px] block mx-auto"
        placeholder="请输入内容"
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
