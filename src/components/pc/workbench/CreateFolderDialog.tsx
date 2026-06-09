import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X } from 'lucide-react';
import { FOLDER_NAME_MAX_LENGTH } from '@/constants/workbench';

interface CreateFolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (name: string) => Promise<void>;
  initialName?: string;
  isRename?: boolean;
}

export default function CreateFolderDialog({
  isOpen,
  onClose,
  onConfirm,
  initialName = '',
  isRename = false,
}: CreateFolderDialogProps) {
  const [folderName, setFolderName] = useState(initialName);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFolderName(initialName);
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    const trimmedName = folderName.slice(0, FOLDER_NAME_MAX_LENGTH).trim();
    if (!trimmedName) return;

    setIsSubmitting(true);
    try {
      await onConfirm(trimmedName);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-[601px] bg-[rgba(15,23,42,1)] rounded-[16px] overflow-hidden flex flex-col p-[32px] gap-[24px]">
        {/* Title */}
        <div className="flex justify-between items-center">
          <h2 className="text-[20px] font-semibold text-[rgba(241,245,249,1)] font-['Poppins']">
            {isRename ? '重命名文件夹' : '新建文件夹'}
          </h2>
          <button
            onClick={onClose}
            className="text-[rgba(148,163,184,1)] hover:text-white transition-colors"
          >
            <X className="w-[20px] h-[20px]" />
          </button>
        </div>

        {/* Form Area */}
        <div className="flex flex-col gap-[12px]">
          <label className="text-[14px] text-[rgba(148,163,184,1)] font-['Inter'] leading-[160%]">
            文件夹名称
          </label>
          <div className="relative">
            <Input
              value={folderName}
              onChange={e => setFolderName(e.target.value)}
              onBlur={() => setFolderName(prev => prev.slice(0, FOLDER_NAME_MAX_LENGTH))}
              placeholder="请输入"
              className="w-full bg-transparent border-[rgba(71,85,105,1)] border-solid border text-white rounded-[6px] pr-16 h-[40px] font-['Inter'] text-[14px] focus:border-[rgba(100,116,139,1)] focus:ring-0"
              autoFocus
              onKeyDown={e => {
                if (e.key === 'Enter' && folderName.trim() && !isSubmitting) {
                  handleConfirm();
                }
              }}
            />
            <span
              className={`absolute right-3 top-1/2 -translate-y-1/2 text-[14px] font-['Inter'] transition-colors ${
                folderName.length > FOLDER_NAME_MAX_LENGTH
                  ? 'text-red-400'
                  : 'text-[rgba(148,163,184,1)]'
              }`}
            >
              {folderName.length}/{FOLDER_NAME_MAX_LENGTH}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-[12px] mt-[5px]">
          <Button
            variant="outline"
            onClick={onClose}
            className="h-[32px] px-[16px] border-[rgba(71,85,105,1)] text-[rgba(203,213,225,1)] bg-transparent hover:bg-[rgba(255,255,255,0.05)] rounded-[6px] font-['Inter'] text-[14px] font-medium"
          >
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!folderName.trim() || isSubmitting}
            className="h-[32px] px-[16px] bg-[rgba(110,41,246,1)] hover:bg-[rgba(124,58,237,1)] text-[rgba(248,250,252,1)] rounded-[6px] border-0 font-['Inter'] text-[14px] font-medium"
          >
            确定
          </Button>
        </div>
      </div>
    </div>
  );
}
