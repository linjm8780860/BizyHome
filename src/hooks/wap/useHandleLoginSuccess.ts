'use client';

import { useCallback } from 'react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { showErrorToast } from '@/utils/toast';
import { useAuthStore } from '@/store/authStore';
import { useUserStore } from '@/store/userStore';

/**
 * 统一处理登录成功后的后续逻辑
 */
export function useHandleLoginSuccess() {
  const router = useRouter();
  const { setAuthenticated } = useAuthStore();
  const { fetchUserMetadata, fetchUserWallet } = useUserStore();

  const handleLoginSuccess = useCallback(
    async (authToken: string) => {
      if (!authToken) {
        showErrorToast('登录失败，未获取到token');
        return;
      }

      Cookies.set('auth_token', authToken, {
        expires: 30,
        // domain: globalThis.location.hostname.includes('bizyair') ? '.bizyair.cn' : undefined,
      });

      setAuthenticated(true);

      const [userMetadata] = await Promise.all([fetchUserMetadata(true), fetchUserWallet(true)]);

      // showSuccessToast('登录成功');

      if (userMetadata?.third_party_binds && userMetadata.third_party_binds.phone === false) {
        router.push('/wap/login/phone');
      } else {
        console.log('test');
        router.push(`/wap/auth/success`);
      }
    },
    [fetchUserMetadata, fetchUserWallet, router, setAuthenticated]
  );

  return handleLoginSuccess;
}
