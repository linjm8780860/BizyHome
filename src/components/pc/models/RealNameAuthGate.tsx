'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { TriangleAlert, X } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/authStore';
import { useRealNameGate } from '@/hooks/useRealNameGate';
import { useUserStore } from '@/store/userStore';

const AUTH_PATHS = new Set(['/account/authentication']);
const HOME_PATHS = new Set(['/', '/home']);
const METADATA_RETRY_DELAY = 5000;
const LOCALE_PREFIX_RE = /^\/(zh|en)(?=\/|$)/;
const PLATFORM_PREFIX_RE = /^\/(pc|wap)(?=\/|$)/;

function normalizeExternalPath(pathname: string | null) {
  let path = (pathname || '').replace(/\/$/, '') || '/';
  path = path.replace(LOCALE_PREFIX_RE, '') || '/';
  path = path.replace(PLATFORM_PREFIX_RE, '') || '/';
  return path;
}

function getLocalePrefix(pathname: string | null) {
  const match = (pathname || '').match(LOCALE_PREFIX_RE);
  return match ? match[0] : '';
}

export default function RealNameAuthGate() {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const fetchUserMetadata = useUserStore(state => state.fetchUserMetadata);
  const { metadata } = useRealNameGate();
  const [open, setOpen] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const hasRequestedMetadataRef = useRef(false);
  const metadataRetryTimerRef = useRef<number | null>(null);

  const hasToken = isAuthenticated || !!Cookies.get('auth_token');
  const normalizedPath = normalizeExternalPath(pathname);
  const localePrefix = getLocalePrefix(pathname);
  const isAuthPage = AUTH_PATHS.has(normalizedPath);
  const isHomePage = HOME_PATHS.has(normalizedPath);

  useEffect(() => {
    return () => {
      if (metadataRetryTimerRef.current) {
        window.clearTimeout(metadataRetryTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasToken) {
      hasRequestedMetadataRef.current = false;
      if (metadataRetryTimerRef.current) {
        window.clearTimeout(metadataRetryTimerRef.current);
        metadataRetryTimerRef.current = null;
      }
      setOpen(false);
      setDismissed(false);
      return;
    }

    if (!metadata && !hasRequestedMetadataRef.current) {
      hasRequestedMetadataRef.current = true;
      void (async () => {
        const nextMetadata = await fetchUserMetadata(false);
        const stillHasToken =
          useAuthStore.getState().isAuthenticated || !!Cookies.get('auth_token');

        if (nextMetadata || !stillHasToken) {
          return;
        }

        hasRequestedMetadataRef.current = false;
        if (metadataRetryTimerRef.current) {
          window.clearTimeout(metadataRetryTimerRef.current);
        }
        metadataRetryTimerRef.current = window.setTimeout(() => {
          setRetryNonce(current => current + 1);
        }, METADATA_RETRY_DELAY);
      })();
    }
  }, [fetchUserMetadata, hasToken, metadata, retryNonce]);

  useEffect(() => {
    if (!hasToken) {
      return;
    }

    if (!metadata) {
      return;
    }

    hasRequestedMetadataRef.current = false;
    if (metadataRetryTimerRef.current) {
      window.clearTimeout(metadataRetryTimerRef.current);
      metadataRetryTimerRef.current = null;
    }

    if (metadata.auth === 1) {
      setDismissed(false);
      setOpen(false);
      return;
    }

    if (isAuthPage) {
      setOpen(false);
      return;
    }

    if (!isHomePage) {
      setDismissed(false);
      setOpen(false);
      router.replace('/');
      return;
    }

    if (!dismissed) {
      setOpen(true);
    }
  }, [dismissed, hasToken, isAuthPage, isHomePage, metadata, router]);

  const handleDismiss = () => {
    setDismissed(true);
    setOpen(false);
  };
  const handleGoAuth = () => {
    setOpen(false);
    router.push(`${localePrefix}/account/authentication`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        if (!nextOpen) {
          handleDismiss();
          return;
        }
        setOpen(true);
      }}
    >
      <DialogContent
        hideCloseButton
        className="w-[min(92vw,680px)] max-w-[680px] overflow-hidden rounded-[24px] border border-[#1E293B] bg-[#0B1220] p-0 shadow-[0_32px_90px_rgba(2,6,23,0.72)]"
        overlayClassName="bg-[#020617]/70 backdrop-blur-[8px]"
        onInteractOutside={event => event.preventDefault()}
      >
        <DialogTitle className="sr-only">实名认证提醒</DialogTitle>

        <div className="relative bg-[#0B1220]">
          <div className="pointer-events-none absolute -left-20 top-[-48px] h-56 w-56 rounded-full bg-[#6E29F6]/20 blur-3xl" />
          <div className="pointer-events-none absolute right-[-36px] top-[-28px] h-44 w-44 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(110,41,246,0.12),transparent_42%,rgba(34,211,238,0.05)_100%)]" />

          <DialogClose asChild>
            <button
              type="button"
              aria-label="关闭实名认证提醒"
              className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/8 bg-white/[0.03] text-slate-400 transition-colors hover:border-white/12 hover:bg-white/[0.06] hover:text-slate-200"
            >
              <X className="h-5 w-5" strokeWidth={1.8} />
            </button>
          </DialogClose>

          <div className="relative px-6 pb-6 pt-20 sm:px-8 sm:pb-8 sm:pt-20">
            <div className="overflow-hidden rounded-[20px] border border-[#6E29F6]/18 bg-[linear-gradient(180deg,rgba(110,41,246,0.18),rgba(15,23,42,0.58))] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex items-start gap-4 px-5 py-6 sm:px-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F59E0B]/12 ring-1 ring-[#F59E0B]/25">
                  <TriangleAlert
                    className="h-6 w-6 fill-[#FACC15] text-[#FACC15]"
                    strokeWidth={1.8}
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-['PingFang_SC'] text-[30px] font-semibold leading-none text-[#F8FAFC] sm:text-[34px]">
                    当前账户未完成实名认证
                  </h2>
                  <p className="mt-4 font-['PingFang_SC'] text-[15px] leading-7 text-slate-300 sm:text-[16px]">
                    根据相关法律法规要求，使用平台服务前需完成实名认证。未完成认证前，平台功能将暂不可用，请尽快完成认证。
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-[18px] border border-white/8 bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
              <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6">
                <p className="font-['PingFang_SC'] text-sm text-slate-400">
                  认证流程通常只需几分钟，完成后即时生效。
                </p>
                <button
                  type="button"
                  onClick={handleGoAuth}
                  className="h-12 min-w-[180px] rounded-[14px] bg-[linear-gradient(135deg,#6D28D9_0%,#7C3AED_55%,#5B21B6_100%)] px-7 font-['PingFang_SC'] text-[16px] font-semibold text-white shadow-[0_14px_36px_rgba(109,40,217,0.34)] transition-all hover:translate-y-[-1px] hover:brightness-105"
                >
                  立即认证
                </button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
