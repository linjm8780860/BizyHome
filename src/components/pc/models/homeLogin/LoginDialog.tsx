'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';

export default function LoginDialog({ children }: { children: React.ReactNode }) {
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

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      <div
        aria-label="close overlay"
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-300 ${
          show ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="fixed left-1/2 top-1/2 z-50 translate-x-[-50%] translate-y-[-50%]">
          <div
            className={`w-[660px] max-w-[92vw] border border-slate-800 bg-slate-950 p-0 sm:rounded-2xl shadow-lg relative transition-all duration-300 ${
              show ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            <button
              aria-label="close"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 h-9 w-9 rounded-full bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center transition-all duration-300"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
