'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ArrowDownToLine, FolderCode, Trash2, Copy, Check, X } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';
import { Button } from '@/components/ui/button';
import { vConfirm } from '@/components/vConfirm';
import { useToast } from '@/components/ui/use-toast';
import { clientFetch } from '@/utils/clientFetch';
import Cookies from 'js-cookie';

interface TextViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileUrl: string;
  output_id: number;
  onFileDeleted?: (deletedOutputId?: number) => void;
  hideActions?: boolean;
}

export default function TextViewer({
  open,
  onOpenChange,
  fileUrl,
  output_id,
  onFileDeleted,
  hideActions = false,
}: TextViewerProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleClose = () => {
    onOpenChange(false);
  };

  const fileName = fileUrl?.split('/').pop() || '';

  // 复制文本内容
  const copyAll = async () => {
    if (!textContent) return;
    try {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('复制失败', e);
    }
  };

  // 下载文件
  const downloadFile = () => {
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/ComfyTaskOutput/${output_id}?token=${Cookies.get(
        'auth_token'
      )}`,
      '_blank'
    );
  };

  // 删除文件
  const deleteFile = async () => {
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

    if (onFileDeleted) {
      onFileDeleted(output_id);
    }
  };

  // 基于扩展名判断是否为文本文件
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  const textExts = ['json', 'md', 'markdown', 'txt', 'yml', 'yaml', 'xml', 'html'];
  const isTextFileByExt = textExts.includes(ext);

  useEffect(() => {
    let mounted = true;
    setTextContent(null);
    setTextError(null);

    if (!open || !fileUrl) return;
    if (!isTextFileByExt) return;

    (async () => {
      try {
        setLoadingText(true);
        const url = `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/ComfyTaskOutput/${output_id}?token=${Cookies.get(
          'auth_token'
        )}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        // 文件大小限制（5MB）
        const MAX_TEXT_SIZE = 5 * 1024 * 1024; // 5MB

        // 先读取为 blob，再检查大小（适用于 302 重定向、chunked 传输等场景）
        const blob = await res.blob();

        if (blob.size > MAX_TEXT_SIZE) {
          if (mounted) {
            setTextError('文件过大，仅支持预览 5MB 以内的文本文件');
            toast({
              title: '文件过大，仅支持预览 5MB 以内的文本文件',
              variant: 'destructive',
              className:
                'cursor-default fixed top-4 left-1/2 transform -translate-x-1/2 w-fit z-[100] bg-gray-800 text-white py-2 px-4 rounded-md shadow-lg',
              duration: 2000,
            });
          }
          return;
        }

        const text = await blob.text();

        try {
          const parsed = JSON.parse(text);
          if (mounted) setTextContent(JSON.stringify(parsed, null, 2));
        } catch {
          if (mounted) setTextContent(text);
        }
      } catch (e: any) {
        console.error('读取文本文件失败', e);
        if (mounted) setTextError('读取文件失败');
      } finally {
        if (mounted) setLoadingText(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [open, fileUrl, output_id, isTextFileByExt]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-[95vw] max-h-[95vh] p-0 border-none bg-transparent shadow-none overflow-hidden"
        hideCloseButton={true}
      >
        <DialogTitle className="sr-only">文本文件</DialogTitle>
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-[60] text-white/70 hover:text-white transition-opacity focus:outline-none"
          title="关闭"
        >
          <X className="w-8 h-8" />
        </button>
        <div className="relative w-[95vw] h-[95vh] flex items-center justify-center">
          <div className="relative max-w-full max-h-[90vh] overflow-hidden">
            {isTextFileByExt ? (
              <div className="max-w-[90vw] max-h-[80vh] bg-gray-900 rounded p-4 overflow-hidden">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <VTooltip content={fileName}>
                    <h3 className="text-sm text-white font-medium truncate px-2 box-border mb-1">
                      {fileName}
                    </h3>
                  </VTooltip>
                  <div className="flex items-center gap-2">
                    <VTooltip content={copied ? '已复制' : '复制全文'}>
                      <Button
                        variant={'secondary'}
                        className="p-1.5 rounded bg-transparent hover:bg-gray-800"
                        onClick={e => {
                          e.stopPropagation();
                          copyAll();
                        }}
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-white" />
                        ) : (
                          <Copy className="h-4 w-4 text-white" />
                        )}
                      </Button>
                    </VTooltip>
                  </div>
                </div>
                <div className="h-px bg-gray-700 mx-2" />

                <div className="max-h-[calc(80vh-48px)] overflow-auto mt-3 pb-20 scrollbar-custom">
                  {loadingText ? (
                    <div className="text-sm text-gray-400">加载中...</div>
                  ) : textError ? (
                    <div className="text-sm text-red-400">{textError}</div>
                  ) : (
                    <pre className="font-mono whitespace-pre-wrap break-words text-sm text-white px-2">
                      {textContent}
                    </pre>
                  )}
                </div>
              </div>
            ) : (
              <div className="w-80 h-80 bg-gray-800 rounded-lg flex items-center justify-center flex-col">
                <FolderCode className="w-32 h-32 text-gray-400" />
                <VTooltip content={fileName}>
                  <p className="text-sm text-white w-full truncate px-5 box-border">{fileName}</p>
                </VTooltip>
              </div>
            )}
          </div>

          {/* 文件控制按钮 */}
          {!hideActions && (
            <div className="absolute bottom-4 right-4 flex space-x-2 z-10">
              <VTooltip content="下载">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={downloadFile}
                >
                  <ArrowDownToLine className="h-5 w-5" />
                </Button>
              </VTooltip>
              <VTooltip content="删除">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={deleteFile}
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
