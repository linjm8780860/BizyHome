import React from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/common/ui/dialog';
import VUploadAudio from '@/components/common/upload/vUploadAudio';

interface AudioPlayerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileUrl: string;
}

export default function AudioPlayerModal({ open, onOpenChange, fileUrl }: AudioPlayerModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px] bg-slate-900 border-slate-800 p-6 shadow-xl">
        <DialogTitle className="text-white mb-4">音频预览</DialogTitle>
        {/* <div className="w-full flex items-center justify-center p-4 bg-gray-800 rounded-lg"> */}
        <VUploadAudio
          previewPrc={fileUrl}
          disabled={true}
          className="w-full bg-gray-800 border-gray-700"
        />
        {/* </div> */}
      </DialogContent>
    </Dialog>
  );
}
