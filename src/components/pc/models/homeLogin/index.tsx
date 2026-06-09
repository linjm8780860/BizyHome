'use client';

import { useEffect, useState } from 'react';
import { useUiStore } from '@/store/uiStore';
import LoginTrigger from './LoginTrigger';
import LoginDialog from './LoginDialog';
import LoginForm from './LoginForm';
import Cookies from 'js-cookie';

export default function HomeLogin() {
  const open = useUiStore(state => state.loginDialogOpen);
  const onClose = useUiStore(state => state.closeLoginDialog);
  const [mounted, setMounted] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => setShow(true));
      return () => cancelAnimationFrame(id);
    }
    setShow(false);
    const timer = setTimeout(() => setMounted(false), 200);
    return () => clearTimeout(timer);
  }, [open]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const inviteCode = new URLSearchParams(window.location.search).get('invite');
    if (inviteCode) {
      const authToken = Cookies.get('auth_token');
      if (!authToken) {
        useUiStore.getState().openLoginDialog();
      }
    }
    localStorage.removeItem('oauth_is_bind');
    localStorage.removeItem('oauth_user_id');
    localStorage.removeItem('oauth_is_switch');
  }, []);

  return (
    <>
      <LoginTrigger />
      {mounted && show && (
        <LoginDialog>
          <LoginForm />
        </LoginDialog>
      )}
    </>
  );
}
