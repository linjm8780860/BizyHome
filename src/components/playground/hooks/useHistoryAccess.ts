import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { useAuthStore } from '@/store/authStore';

export function useHistoryAccess() {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const [authResolved, setAuthResolved] = useState(false);
  const [hasAuthCookie, setHasAuthCookie] = useState(false);

  useEffect(() => {
    setHasAuthCookie(!!Cookies.get('auth_token'));
    setAuthResolved(true);
  }, [isAuthenticated]);

  return {
    authResolved,
    canRequestHistory: isAuthenticated || hasAuthCookie,
  };
}
