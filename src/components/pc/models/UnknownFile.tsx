'use client';

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ArrowDownToLine, FolderCode, Trash2 } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';
import { Button } from '@/components/ui/button';
import { vConfirm } from '@/components/vConfirm';
import { clientFetch } from '@/utils/clientFetch';
import Cookies from 'js-cookie';

interface VideoPlayerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileUrl: string;
  output_id: number;
  onFileDeleted?: (deletedOutputId?: number) => void;
  hideActions?: boolean;
}

export default function UnknownFile({
  open,
  onOpenChange,
  fileUrl,
  output_id,
  onFileDeleted,
  hideActions = false,
}: VideoPlayerProps) {
  const handleClose = () => {
    onOpenChange(false);
  };
  const fileName = fileUrl.split('/').pop();
  const downloadVideo = () => {
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/ComfyTaskOutput/${output_id}?token=${Cookies.get('auth_token')}`,
      '_blank'
    );
  };

  const deleteVideo = async () => {
    const isConfirm = await vConfirm('确定要删除该文件吗？', {
      cancelText: '再想想',
      confirmColor: 'bg-red-600',
    });

    if (!isConfirm) return;
    await clientFetch(`/w/v1/comfy/task/output/${output_id}`, {
      method: 'DELETE',
    }).catch(error => {
      console.error('删除文件失败:', error);
      return { code: -1, error: true };
    });
    handleClose();

    // 无论删除是否成功都调用回调，保持UI一致性
    if (onFileDeleted) {
      onFileDeleted(output_id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 border-none bg-transparent shadow-none overflow-hidden">
        <DialogTitle className="sr-only">未知文件</DialogTitle>

        <div className="relative w-[95vw] h-[95vh] flex items-center justify-center">
          <div className="relative max-w-full max-h-[90vh] overflow-hidden">
            <div className="w-80 h-80 bg-gray-800 rounded-lg flex items-center justify-center flex-col">
              <FolderCode className="w-32 h-32 text-gray-400" />
              <VTooltip content={fileName}>
                <p className="text-sm text-white w-full truncate px-5 box-border">{fileName}</p>
              </VTooltip>
            </div>
          </div>

          {/* 文件控制按钮 */}
          {!hideActions && (
            <div className="absolute bottom-4 right-4 flex space-x-2 z-10">
              <VTooltip content="下载">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={downloadVideo}
                >
                  <ArrowDownToLine className="h-5 w-5" />
                </Button>
              </VTooltip>
              <VTooltip content="删除">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={deleteVideo}
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </VTooltip>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
