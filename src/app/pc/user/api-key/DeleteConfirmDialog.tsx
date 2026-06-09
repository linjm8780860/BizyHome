'use client';

import React from 'react';
import {
  DialogFooter,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export const DeleteConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  description,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  description: string;
}) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#020617] border-slate-800 p-8 rounded-xl max-w-md">
        <DialogTitle className="text-xl font-bold mb-2 text-white text-left">确认删除</DialogTitle>
        <DialogDescription className="text-sm text-slate-400 mb-4 text-left leading-relaxed">
          您确定要删除此API密钥{' '}
          <span className="text-white font-medium">&ldquo;{description || '无描述'}&rdquo;</span>{' '}
          吗？此操作无法撤销。
        </DialogDescription>
        <DialogFooter className="flex gap-3">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white h-11"
          >
            取消
          </Button>
          <Button
            onClick={onConfirm}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white h-11"
          >
            删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
