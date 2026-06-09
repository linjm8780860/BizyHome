'use client';

import { useCallback } from 'react';
// import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { showErrorToast } from '@/utils/toast';
import { useAuthStore } from '@/store/authStore';
import { useUserStore } from '@/store/userStore';
import { useUiStore } from '@/store/uiStore';
import { addAuthToken } from '@/utils/utils';

/**
 * 统一处理登录成功后的后续逻辑
 */
export function useHandleLoginSuccess() {
  const router = useRouter();
  const { setAuthenticated } = useAuthStore();
  const { fetchUserMetadata, fetchUserWallet } = useUserStore();
  const { closeLoginDialog, openBindPhoneDialog } = useUiStore();

  const handleLoginSuccess = useCallback(
    async (authToken: string) => {
      if (!authToken) {
        showErrorToast('登录失败，未获取到token');
        return;
      }
      addAuthToken(authToken);

      setAuthenticated(true);

      const [userMetadata] = await Promise.all([fetchUserMetadata(true), fetchUserWallet(true)]);

      // showSuccessToast('登录成功');

      closeLoginDialog();

      if (userMetadata?.third_party_binds && userMetadata.third_party_binds.phone === false) {
        openBindPhoneDialog();
      } else {
        router.refresh();
        // window.location.reload();
      }
    },
    [
      closeLoginDialog,
      fetchUserMetadata,
      fetchUserWallet,
      openBindPhoneDialog,
      router,
      setAuthenticated,
    ]
  );

  return handleLoginSuccess;
}
