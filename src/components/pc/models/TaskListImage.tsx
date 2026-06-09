'use client';

import { useState, useEffect, useRef } from 'react';
import { FolderCode, Send, Loader2, Sparkles, Download, Box } from 'lucide-react';
import ImageViewer from './ImageViewer';
import VideoPlayer from './VideoPlayer';
import TextViewer from './TextViewer';
import UnknownFile from './UnknownFile';
import ModelViewer from './ModelViewer';
import VTooltip from '@/components/pc/models/vTooltip';
import { Image as ImageIcon } from 'lucide-react';
import { useTaskStore } from '@/store/taskStore';
import VUploadAudio from '@/components/common/upload/vUploadAudio';
import { isVideoFile, isAudioFile, isImageFile, isModelFile, isFileExt } from '@/utils/fileTypes';
import { useUserStore } from '@/store/userStore';
import PublishWorkModal from '@/components/personal_space/PublishWorkModal';
import { vConfirm } from '@/components/vConfirm';
import { clientFetch } from '@/utils/clientFetch';
import { toComfyui } from '@/utils/utils';
import { imageToOss } from '@/components/common/upload/imageToOss';
import { calculateHash } from '@/components/common/upload/computeHash';
import { useSearchParams } from 'next/navigation';

interface TaskListImageProps {
  urlArray: any[];
  status?: string;
  onCancel?: () => void;
  webAppId?: string;
  isExportMode?: boolean;
  isEditWorkflowMode?: boolean;
  setCoverImageUrl?: (url: string) => void;
  taskId?: number;
}

export default function TaskListImage({
  urlArray,
  webAppId,
  taskId,
  isExportMode = false,
  isEditWorkflowMode = false,
  setCoverImageUrl = undefined,
  onCancel,
}: TaskListImageProps) {
  const { loadWorkflowFromUrl, clearCanvas, setWorkflowJsonName, exportCurrentStep } =
    useTaskStore();
  const { metadata: currentUser } = useUserStore();
  const searchParams = useSearchParams();
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [selectedLocalIndex, setSelectedLocalIndex] = useState<number>(0); // 保存localUrlArray的索引
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);
  const [isModelViewerOpen, setIsModelViewerOpen] = useState(false);
  const tempUrlArray = urlArray.filter((item: any) => item.error_type == 'NOT_ERROR');
  const [localUrlArray, setLocalUrlArray] = useState(tempUrlArray);
  const [isUnknownFileOpen, setIsUnknownFileOpen] = useState(false);
  const [isFileExtOpen, setIsFileExtOpen] = useState(false);
  const isDeleting = useRef(false);
  // 发布相关状态
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [publishOutput, setPublishOutput] = useState<any>(null);
  // 再次生成相关状态
  const [makeCopyLoading, setMakeCopyLoading] = useState(false);

  useEffect(() => {
    if (!isDeleting.current) {
      setLocalUrlArray(tempUrlArray);
    }
  }, [urlArray]);

  const imageUrls = localUrlArray
    .filter((item: any) => isImageFile(item.output_ext))
    .map((item: any) => item.object_url);

  // 获取图片对应的output_ids
  const imageOutputIds = localUrlArray
    .filter((item: any) => isImageFile(item.output_ext))
    .map((item: any) => item.id);

  const handleImageClick = (index: number) => {
    const item = localUrlArray[index];
    setSelectedLocalIndex(index); // 保存localUrlArray的索引，用于视频和未知文件

    if (isVideoFile(item.output_ext)) {
      // 如果是视频文件，打开视频播放器
      setIsVideoPlayerOpen(true);
    } else if (isModelFile(item.output_ext)) {
      setIsModelViewerOpen(true);
    } else if (isImageFile(item.output_ext)) {
      // 如果是图片，需要找到该图片在imageUrls中的索引
      const imageOnlyIndex =
        localUrlArray.slice(0, index + 1).filter(item => isImageFile(item.output_ext)).length - 1;

      setSelectedImageIndex(imageOnlyIndex);
      setIsViewerOpen(true);
    } else if (isAudioFile(item.output_ext)) {
      // 音频文件不处理点击（直接在组件内播放）
    } else if (isFileExt(item.output_ext)) {
      // 如果是文本文件，打开文件
      setIsFileExtOpen(true);
    } else {
      // 如果是未知文件，打开未知文件
      setIsUnknownFileOpen(true);
    }
  };

  const handlePublish = (output: any) => {
    // 构造完整的 output 对象，包含 task_id
    const outputWithTaskId = {
      ...output,
      task_id: taskId,
    };
    setPublishOutput(outputWithTaskId);
    setIsPublishModalOpen(true);
  };

  const handleMakeCopy = async (output: any) => {
    try {
      setMakeCopyLoading(true);
      if (webAppId) {
        const res = await clientFetch(`/x/v1/bizy_models/versions/${webAppId}`);
        window.open(`/community/app/${res.data.bizy_model_id}?taskId=${taskId}`, '_blank');
        return;
      }
      const res = await clientFetch(`/w/v1/comfy/task/output/${output.id}/workflow`, {
        method: 'GET',
      }).catch(error => {
        console.error('做同款失败:', error);
        return { code: -1 };
      });

      const isConfirm = await vConfirm(
        <p>
          请选择再次生成的位置，
          <br />
          ⚠️ 提示：覆盖操作无法撤销，请谨慎选择
        </p>,
        {
          confirmText: '覆盖当前画布',
          cancelText: '在新画布中生成',
          confirmColor: 'bg-red-600',
        }
      );
      if (isConfirm === undefined) return;

      if (isConfirm) {
        const workflowId = searchParams?.get('id');
        clearCanvas('noPrompt');
        setWorkflowJsonName(res.data.name);

        await clientFetch(`/x/v1/comfy/draft/${workflowId}/rename`, {
          method: 'PUT',
          body: {
            name: res.data.name,
          },
        });

        const resJson = await fetch(res.data.content_url);
        const workflowJsonData = await resJson.json();
        loadWorkflowFromUrl(res.data.content_url);

        const file = new File([JSON.stringify(workflowJsonData)], 'workflow.json', {
          type: 'application/json',
        });
        const ossRes = await imageToOss(file, 'drafts');
        let node_num = 0;
        if (workflowJsonData.nodes && workflowJsonData.nodes.length) {
          node_num = workflowJsonData.nodes.length;
        }
        const hashObj = await calculateHash(
          new File([JSON.stringify(workflowJsonData)], 'workflow.json', {
            type: 'application/json',
          })
        );
        const checksum = hashObj.sha256sum;

        await clientFetch(`/x/v1/comfy/draft/${workflowId}/save`, {
          method: 'PUT',
          body: {
            content_key: ossRes.ossTokenFile.object_key,
            node_num,
            checksum,
            type: 2,
          },
        });
      } else {
        const resDraft = await clientFetch('/x/v1/comfy/draft', {
          method: 'POST',
          body: {
            name: res.data.name,
            create_mode: 'TASK_OUTPUT',
            comfy_task_output_id: output.id,
            type: 2,
          },
        });
        await toComfyui(`/comfy-ui?id=${resDraft.data.id}&load=local`, {
          method: 'open',
          target: '_blank',
        });
      }
    } catch (error) {
      console.error('makeCopy 执行失败:', error);
    } finally {
      setMakeCopyLoading(false);
    }
  };

  const handleImageDeleted = (deletedOutputId?: number) => {
    isDeleting.current = true;
    setIsViewerOpen(false);
    setIsVideoPlayerOpen(false);
    setIsModelViewerOpen(false);

    if (deletedOutputId) {
      const updatedUrlArray = localUrlArray.filter(item => item.id !== deletedOutputId);
      setLocalUrlArray(updatedUrlArray);
    }

    if (onCancel) {
      onCancel();
    }

    setTimeout(() => {
      isDeleting.current = false;
    }, 500);
  };

  const handleDialogChange = (open: boolean) => {
    setIsViewerOpen(open);
  };

  const handleVideoPlayerChange = (open: boolean) => {
    setIsVideoPlayerOpen(open);
  };

  // const renderFileIcon = (output: any) => {
  //   if (isVideoFile(output.output_ext)) {
  //     return (
  //       <svg
  //         className="text-white h-8 w-8"
  //         viewBox="0 0 24 24"
  //         fill="none"
  //         xmlns="http://www.w3.org/2000/svg"
  //       >
  //         <path d="M8 5.14V19.14L19 12.14L8 5.14Z" fill="currentColor" />
  //       </svg>
  //     );
  //   }
  //   return <ZoomIn className="text-white h-8 w-8" />;
  // };
  const canSetAsCover = (ext: string) => isImageFile(ext) || isVideoFile(ext);

  function handleUnknownFileChange(open: boolean): void {
    setIsUnknownFileOpen(open);
  }

  return (
    <>
      <div className="w-full grid grid-cols-2 gap-1">
        {localUrlArray.map((output: any, index: number) => {
          const showCoverIcon =
            (isExportMode || isEditWorkflowMode) &&
            setCoverImageUrl &&
            canSetAsCover(output.output_ext) &&
            (exportCurrentStep === null || exportCurrentStep === 2);

          return (
            output.object_url && (
              <div
                key={output.id}
                className={`relative overflow-hidden group ${
                  isAudioFile(output.output_ext)
                    ? 'col-span-2 h-16 cursor-default'
                    : 'cursor-zoom-in'
                }`}
                onClick={() => handleImageClick(index)}
              >
                {isVideoFile(output.output_ext) ? (
                  <img
                    src={`${output.object_url}?x-oss-process=video/snapshot,t_000,f_jpg,w_360,m_fast`}
                    alt=""
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : isModelFile(output.output_ext) ? (
                  <div className="w-full h-full bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.12),_rgba(55,65,81,0.95)_65%)] flex flex-col items-center justify-center gap-2 transition-transform duration-300 group-hover:scale-105">
                    <Box className="w-14 h-14 text-white/80" />
                    <div className="text-center px-3">
                      <p className="text-sm font-medium text-white">3D Model</p>
                      <p className="text-xs text-gray-300">{output.output_ext?.toUpperCase()}</p>
                    </div>
                  </div>
                ) : isImageFile(output.output_ext) ? (
                  <img
                    src={`${output.object_url}?&x-oss-process=image/resize,w_480,m_lfit/format,webp`}
                    alt=""
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : isAudioFile(output.output_ext) ? (
                  <div
                    className="pt-4 flex items-center gap-1 pr-1"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="flex-1 min-w-0">
                      <VUploadAudio
                        previewPrc={output.object_url}
                        disabled={true}
                        className="w-full bg-gray-800 border-gray-600"
                      />
                    </div>
                    <VTooltip content="下载音频">
                      <div
                        className="p-1.5 rounded-full hover:bg-gray-700 cursor-pointer transition-colors"
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = output.object_url;
                          link.download = `audio_${Date.now()}.mp3`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                      >
                        <Download className="w-4 h-4 text-gray-400 hover:text-white" />
                      </div>
                    </VTooltip>
                  </div>
                ) : (
                  <div className="w-full h-full bg-gray-700/50 flex items-center justify-center">
                    <FolderCode className="w-16 h-16 text-gray-400" />
                  </div>
                )}
                {!isAudioFile(output.output_ext) && (
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300">
                    {/* Top Right: Cover Icon */}
                    {showCoverIcon && (
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                        <VTooltip content="设为封面">
                          <ImageIcon
                            data-testid="comfy-task-set-cover-image"
                            className="w-5 h-5 text-white cursor-pointer hover:text-purple-400"
                            onClick={e => {
                              e.stopPropagation();
                              setCoverImageUrl(output.object_url);
                            }}
                          />
                        </VTooltip>
                      </div>
                    )}

                    {/* Center: Zoom Icon Removed */}

                    {/* Bottom Right: Action Buttons */}
                    <div className="absolute bottom-1 right-1 flex flex-row gap-1 opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 z-20">
                      {!output.creation_id &&
                        (isImageFile(output.output_ext) || isVideoFile(output.output_ext)) && (
                          <VTooltip content="发布">
                            <div
                              className="flex items-center justify-center w-7 h-7 rounded-full bg-black/50 hover:bg-purple-600 backdrop-blur-sm cursor-pointer transition-colors text-white"
                              onClick={e => {
                                e.stopPropagation();
                                handlePublish(output);
                              }}
                            >
                              <Send className="w-3.5 h-3.5" />
                            </div>
                          </VTooltip>
                        )}

                      <VTooltip content="再次生成">
                        <div
                          className="flex items-center justify-center w-7 h-7 rounded-full bg-black/50 hover:bg-purple-600 backdrop-blur-sm cursor-pointer transition-colors text-white"
                          onClick={e => {
                            e.stopPropagation();
                            handleMakeCopy(output);
                          }}
                        >
                          {makeCopyLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 fill-white text-white" />
                          )}
                        </div>
                      </VTooltip>
                    </div>
                  </div>
                )}
              </div>
            )
          );
        })}
      </div>

      {/* 图片查看器 */}
      {imageUrls.length > 0 && (
        <ImageViewer
          open={isViewerOpen}
          onOpenChange={handleDialogChange}
          imageUrl={imageUrls[0]}
          imageUrls={imageUrls}
          webAppId={webAppId}
          initialIndex={selectedImageIndex}
          ouput_id={imageOutputIds[selectedImageIndex]}
          outputIds={imageOutputIds}
          taskId={taskId}
          onImageDeleted={handleImageDeleted}
          isExportMode={isExportMode}
          isEditWorkflowMode={isEditWorkflowMode}
          setCoverImageUrl={setCoverImageUrl}
        />
      )}

      {/* 视频播放器 */}
      {localUrlArray[selectedLocalIndex]?.object_url && (
        <VideoPlayer
          open={isVideoPlayerOpen}
          onOpenChange={handleVideoPlayerChange}
          videoUrl={localUrlArray[selectedLocalIndex].object_url}
          webAppId={webAppId}
          output_id={localUrlArray[selectedLocalIndex].id}
          taskId={taskId}
          onVideoDeleted={handleImageDeleted}
          isExportMode={isExportMode}
          isEditWorkflowMode={isEditWorkflowMode}
          setCoverImageUrl={setCoverImageUrl}
          creationId={localUrlArray[selectedLocalIndex].creation_id}
          onPublished={() => {
            // 更新当前选中视频的发布状态
            setLocalUrlArray(prev =>
              prev.map(item =>
                item.id === localUrlArray[selectedLocalIndex].id
                  ? { ...item, creation_id: 1 } // 标记已发布
                  : item
              )
            );
          }}
        />
      )}

      {localUrlArray[selectedLocalIndex]?.object_url && (
        <ModelViewer
          open={isModelViewerOpen}
          onOpenChange={setIsModelViewerOpen}
          modelUrl={localUrlArray[selectedLocalIndex].object_url}
          output_id={localUrlArray[selectedLocalIndex].id}
          onModelDeleted={handleImageDeleted}
        />
      )}

      {localUrlArray[selectedLocalIndex]?.object_url && (
        <TextViewer
          open={isFileExtOpen}
          onOpenChange={setIsFileExtOpen}
          fileUrl={localUrlArray[selectedLocalIndex]?.object_url}
          output_id={localUrlArray[selectedLocalIndex]?.id}
          onFileDeleted={deletedId => {
            // 删除后更新你的数组
            setLocalUrlArray(prev => prev.filter(item => item.id !== deletedId));
          }}
        />
      )}

      {localUrlArray[selectedLocalIndex]?.object_url && (
        <div>
          <UnknownFile
            open={isUnknownFileOpen}
            onOpenChange={handleUnknownFileChange}
            fileUrl={localUrlArray[selectedLocalIndex]?.object_url}
            output_id={localUrlArray[selectedLocalIndex]?.id}
            onFileDeleted={handleImageDeleted}
          />
        </div>
      )}

      {/* 发布作品弹窗 */}
      {currentUser?.id && (
        <PublishWorkModal
          open={isPublishModalOpen}
          onOpenChange={setIsPublishModalOpen}
          initialOutput={publishOutput}
          userId={currentUser.id}
          onSuccess={publishedIds => {
            // 发布成功后的回调
            if (publishedIds && publishedIds.length > 0) {
              setLocalUrlArray(prev =>
                prev.map(item =>
                  publishedIds.includes(item.id)
                    ? { ...item, creation_id: 1 } // 标记为已发布
                    : item
                )
              );
            }
          }}
        />
      )}
    </>
  );
}
