'use client';

import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CircleCheckBig } from 'lucide-react';
import { useAuthFlowStore } from '@/store/authFlowStore';
import { useUserStore } from '@/store/userStore';

interface EnterpriseSuccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function EnterpriseSuccessModal({
  open,
  onOpenChange,
}: EnterpriseSuccessModalProps) {
  const [countdown, setCountdown] = useState(5);
  const { clearDraft } = useAuthFlowStore();
  const { fetchUserMetadata } = useUserStore();

  useEffect(() => {
    if (open) {
      setCountdown(5);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    if (countdown === 0) {
      handleClose();
      return;
    }

    const timer = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown, open]);

  const handleClose = () => {
    onOpenChange(false);
    clearDraft();
    fetchUserMetadata(true);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="w-[360px] max-w-[90vw] bg-[#334155] border-none p-0 overflow-hidden rounded-xl font-pingfang shadow-2xl [&>button]:hidden sm:rounded-2xl">
        <div className="flex flex-col items-center justify-center pt-8 pb-10 px-6 gap-6">
          <CircleCheckBig className="w-[56px] h-[56px] text-[#52C41A]" strokeWidth={1} />
          <DialogTitle className="text-[18px] text-white font-medium tracking-wide">
            认证成功
          </DialogTitle>
          <Button
            onClick={handleClose}
            className="w-[120px] h-[24px] mt-2 bg-[#6E29F6] hover:bg-[#5D22D1] text-white font-medium text-[14px] rounded-[6px] transition-colors"
          >
            返回主界面 ({countdown}s)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
