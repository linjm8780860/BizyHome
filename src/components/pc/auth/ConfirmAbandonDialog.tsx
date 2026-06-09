'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface ConfirmAbandonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: 'individual' | 'org';
  loading: boolean;
  onConfirm: () => void;
}

export default function ConfirmAbandonDialog({
  open,
  onOpenChange,
  type,
  loading,
  onConfirm,
}: ConfirmAbandonDialogProps) {
  const label = type === 'individual' ? '个人' : '企业';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-[400px] bg-slate-950 border-slate-800 rounded-xl font-pingfang">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-slate-100 flex items-center gap-2">
            确认撤销
          </DialogTitle>
          <DialogDescription className="sr-only">确认撤销并注销当前认证流程</DialogDescription>
        </DialogHeader>

        <p className="text-sm text-slate-400 py-4">
          确定要撤销进行中的{label}认证吗？撤销后需要重新开始认证流程。
        </p>

        <DialogFooter className="flex flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1 border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            取消
          </Button>
          <Button
            className="flex-1 bg-[#6E29F6] hover:bg-[#6E29F6] text-white"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : '确认撤销'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
