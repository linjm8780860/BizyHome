'use client';

import { useState } from 'react';
// import NextImage from 'next/image';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ArrowDownToLine, Trash2, Image as ImageIcon, Send, X } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';
import { Button } from '@/components/ui/button';
import { vConfirm } from '@/components/vConfirm';
import { clientFetch } from '@/utils/clientFetch';
// import { toComfyui } from '@/utils/utils';
// import makeIcon from '@/assets/images/make.svg';
import { useTaskStore } from '@/store/taskStore';
// import { imageToOss } from '@/components/common/upload/imageToOss';
// import { calculateHash } from '@/components/common/upload/computeHash';
// import { useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
import PublishWorkModal from '@/components/personal_space/PublishWorkModal';
import { useUserStore } from '@/store/userStore';

interface VideoPlayerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videoUrl: string;
  output_id: number;
  webAppId?: string;
  onVideoDeleted?: (deletedOutputId?: number) => void;
  taskId?: number;
  isExportMode?: boolean;
  isEditWorkflowMode?: boolean;
  setCoverImageUrl?: (url: string) => void;
  hideActions?: boolean;
  creationId?: number;
  onPublished?: () => void;
}

export default function VideoPlayer({
  open,
  onOpenChange,
  videoUrl,
  output_id,
  // webAppId,
  onVideoDeleted,
  taskId,
  isExportMode = false,
  isEditWorkflowMode = false,
  setCoverImageUrl,
  hideActions = false,
  creationId,
  onPublished,
}: VideoPlayerProps) {
  // const [loading, setLoading] = useState(false);
  // const searchParams = useSearchParams();
  const { exportCurrentStep } = useTaskStore();
  const { metadata: currentUser } = useUserStore();

  // 发布相关状态
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);

  const handleClose = () => {
    onOpenChange(false);
  };

  const downloadVideo = () => {
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/ComfyTaskOutput/${output_id}?token=${Cookies.get('auth_token')}`,
      '_blank'
    );
  };

  const handlePublish = () => {
    setIsPublishModalOpen(true);
  };

  const deleteVideo = async () => {
    const isConfirm = await vConfirm('确定要删除该视频吗？', {
      cancelText: '再想想',
      confirmColor: 'bg-red-600',
    });

    if (!isConfirm) return;

    await clientFetch(`/w/v1/comfy/task/output/${output_id}`, {
      method: 'DELETE',
    }).catch(error => {
      console.error('删除视频失败:', error);
      return { code: -1, error: true };
    });

    handleClose();

    // 改进条件判断，涵盖更多可能的成功响应格式
    // const isSuccess =
    //   !res.error &&
    //   (res.code === 0 ||
    //     res.status === 200 ||
    //     res.success === true ||
    //     res.ok === true ||
    //     (res.status >= 200 && res.status < 300) ||
    //     // 如果没有明确的错误标识，也认为是成功
    //     (!res.code && !res.status && !res.hasOwnProperty('success') && !res.error));

    // 无论删除是否成功都调用回调，保持UI一致性
    if (onVideoDeleted) {
      onVideoDeleted(output_id);
    }
  };

  // const makeCopyVideo = async () => {
  //   try {
  //     // 开始loading
  //     setLoading(true);
  //     if (webAppId) {
  //       const res = await clientFetch(`/x/v1/bizy_models/versions/${webAppId}`);
  //       window.open(`/community/app/${res.data.bizy_model_id}?taskId=${taskId}`, '_blank');
  //       return;
  //     }
  //     const res = await clientFetch(`/w/v1/comfy/task/output/${output_id}/workflow`, {
  //       method: 'GET',
  //     }).catch(error => {
  //       console.error('做同款失败:', error);
  //       return { code: -1 };
  //     });

  //     const isConfirm = await vConfirm(
  //       <p>
  //         请选择再次生成的位置，
  //         <br />
  //         ⚠️ 提示：覆盖操作无法撤销，请谨慎选择
  //       </p>,
  //       {
  //         confirmText: '覆盖当前画布',
  //         cancelText: '在新画布中生成',
  //         confirmColor: 'bg-red-600',
  //       }
  //     );

  //     if (isConfirm) {
  //       const workflowId = searchParams?.get('id');
  //       clearCanvas('noPrompt');
  //       setWorkflowJsonName(res.data.name);

  //       await clientFetch(`/x/v1/comfy/draft/${workflowId}/rename`, {
  //         method: 'PUT',
  //         body: {
  //           name: res.data.name,
  //         },
  //       });

  //       const resJson = await fetch(res.data.content_url);
  //       const workflowJsonData = await resJson.json();
  //       loadWorkflow(workflowJsonData);

  //       const file = new File([JSON.stringify(workflowJsonData)], 'workflow.json', {
  //         type: 'application/json',
  //       });
  //       const ossRes = await imageToOss(file, 'drafts');
  //       let node_num = 0;
  //       if (workflowJsonData.nodes && workflowJsonData.nodes.length) {
  //         node_num = workflowJsonData.nodes.length;
  //       }
  //       const hashObj = await calculateHash(
  //         new File([JSON.stringify(workflowJsonData)], 'workflow.json', {
  //           type: 'application/json',
  //         })
  //       );
  //       const checksum = hashObj.sha256sum;

  //       await clientFetch(`/x/v1/comfy/draft/${workflowId}/save`, {
  //         method: 'PUT',
  //         body: {
  //           content_key: ossRes.ossTokenFile.object_key,
  //           node_num,
  //           checksum,
  //           type: 2,
  //         },
  //       });
  //     } else {
  //       const resDraft = await clientFetch('/x/v1/comfy/draft', {
  //         method: 'POST',
  //         body: {
  //           name: res.data.name,
  //           create_mode: 'TASK_OUTPUT',
  //           comfy_task_output_id: output_id,
  //           type: 2,
  //         },
  //       });
  //       await toComfyui(`/comfy-ui?id=${resDraft.data.id}&load=local`, {
  //         method: 'open',
  //         target: '_blank',
  //       });
  //     }
  //   } catch (error) {
  //     console.error('makeCopyVideo 执行失败:', error);
  //   } finally {
  //     // 关闭loading
  //     setLoading(false);
  //     handleClose();
  //   }
  // };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="z-[999] max-w-[95vw] max-h-[95vh] p-0 border-none bg-transparent shadow-none overflow-hidden"
        hideCloseButton={true}
        onOpenAutoFocus={e => e.preventDefault()}
      >
        <DialogTitle className="sr-only">视频播放器</DialogTitle>

        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-[60] text-white/70 hover:text-white transition-opacity focus:outline-none"
          title="关闭"
        >
          <X className="w-8 h-8" />
        </button>

        {/* Loading 遮罩层 */}
        {/* {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
              <p className="text-white mt-4">处理中...</p>
            </div>
          </div>
        )} */}

        <div
          className="relative w-[95vw] h-[95vh] flex items-center justify-center"
          onClick={handleClose}
        >
          <div className="relative max-w-full max-h-[90vh] overflow-hidden">
            <video
              src={videoUrl}
              controls
              className="max-w-full max-h-[90vh] object-contain"
              autoPlay
            />
          </div>

          {/* 视频控制按钮 */}
          {!hideActions && (
            <div className="absolute bottom-4 right-4 flex space-x-2 z-10">
              {(isExportMode || isEditWorkflowMode) &&
                setCoverImageUrl &&
                (exportCurrentStep === null || exportCurrentStep === 2) && (
                  <VTooltip content="设为封面">
                    <Button
                      className="bg-purple-700/90 hover:bg-purple-500/80"
                      variant={'secondary'}
                      onClick={() => {
                        setCoverImageUrl(videoUrl);
                        handleClose();
                      }}
                    >
                      <ImageIcon className="h-5 w-5" />
                    </Button>
                  </VTooltip>
                )}
              <VTooltip content="发布">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={handlePublish}
                  disabled={!!creationId}
                  style={{ display: creationId ? 'none' : 'flex' }}
                >
                  <Send className="h-5 w-5" />
                </Button>
              </VTooltip>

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
      {/* 发布作品弹窗 */}
      {currentUser?.id && (
        <PublishWorkModal
          open={isPublishModalOpen}
          onOpenChange={setIsPublishModalOpen}
          initialOutput={
            {
              id: output_id,
              object_url: videoUrl,
              output_ext: '.mp4',
              task_id: taskId,
            } as any
          }
          userId={currentUser.id}
          onSuccess={publishedIds => {
            // 发布成功后的回调
            if (publishedIds && publishedIds.length > 0) {
              if (onPublished) {
                onPublished();
              }
            }
          }}
        />
      )}
    </Dialog>
  );
}
