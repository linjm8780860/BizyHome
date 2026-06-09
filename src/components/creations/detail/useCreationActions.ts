'use client';

import { useState } from 'react';
import { Creation } from '@/types/creations';
import { creationsService } from '@/services/creationsService';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { eventManager } from '@/lib/eventManager';
import { clientFetch } from '@/utils/clientFetch';
import { toComfyui, isLoginPermit } from '@/utils/utils';
// import { downloadUrlAsFile } from '@/utils/batchDownload';
//点赞收藏下载等逻辑
export function useCreationActions(
  initialCreation: Creation | null,
  setCreation: React.Dispatch<React.SetStateAction<Creation | null>>
) {
  const [isMaking, setIsMaking] = useState(false);

  const handleLike = async () => {
    if (!initialCreation) return;

    const isLiked = initialCreation.liked;
    const newCount = (initialCreation.counter?.liked_count || 0) + (isLiked ? -1 : 1);

    setCreation(prev =>
      prev
        ? {
            ...prev,
            liked: !isLiked,
            counter: { ...prev.counter, liked_count: newCount },
          }
        : null
    );

    try {
      await creationsService.likeCreation(initialCreation.id);
      showSuccessToast(isLiked ? '已取消点赞' : '点赞成功');
      eventManager.emit('creation:update', {
        id: initialCreation.id,
        liked: !isLiked,
        liked_count: newCount,
      });
    } catch (error) {
      console.error('Like operation failed', error);
      setCreation(prev =>
        prev
          ? {
              ...prev,
              liked: isLiked,
              counter: {
                ...prev.counter,
                liked_count: (prev.counter?.liked_count || 0) + (isLiked ? 1 : -1),
              },
            }
          : null
      );
    }
  };

  const handleFork = async () => {
    if (!initialCreation) return;

    if (initialCreation.source === 'my') {
      showErrorToast('不能收藏自己的作品');
      return;
    }

    const isForked = initialCreation.forked;
    const newCount = (initialCreation.counter?.forked_count || 0) + (isForked ? -1 : 1);

    setCreation(prev =>
      prev
        ? {
            ...prev,
            forked: !isForked,
            counter: { ...prev.counter, forked_count: newCount },
          }
        : null
    );

    try {
      if (isForked) {
        await creationsService.unforkCreation(initialCreation.id);
        showSuccessToast('已取消收藏');
      } else {
        await creationsService.forkCreation(initialCreation.id);
        showSuccessToast('收藏成功');
      }
      eventManager.emit('creation:update', {
        id: initialCreation.id,
        forked: !isForked,
        forked_count: newCount,
      });
    } catch (error) {
      console.error('Fork operation failed', error);
      setCreation(prev =>
        prev
          ? {
              ...prev,
              forked: isForked,
              counter: {
                ...prev.counter,
                forked_count: (prev.counter?.forked_count || 0) + (isForked ? 1 : -1),
              },
            }
          : null
      );
    }
  };

  const handleMakeSame = async () => {
    if (!initialCreation) return;
    const { webapp, workflow } = initialCreation.resources_used || {};
    const content_url = initialCreation.content_url;

    if (webapp?.id) {
      window.open(`/community/app/${webapp.id}?creation_id=${initialCreation.id}`, '_blank');
      return;
    }

    if (workflow?.bizy_model_version_id || workflow?.id || content_url) {
      try {
        setIsMaking(true);
        const versionId = workflow?.bizy_model_version_id || workflow?.id;

        const payload: any = {
          name: initialCreation.name || workflow?.name || '未命名工作流',
          type: 2,
          creation_id: initialCreation.id,
        };

        if (versionId) {
          payload.create_mode = 'COMMUNITY';
          payload.bizy_model_version_id = versionId;
        } else if (content_url) {
          payload.create_mode = 'CREATION';
          payload.content_key =
            (initialCreation as any).content_key || content_url.split('.cn/')[1] || '';
        }

        const resDraft = await clientFetch('/x/v1/comfy/draft', {
          method: 'POST',
          body: payload,
        });

        if (resDraft.code === 20000 || resDraft.status) {
          await toComfyui(`/comfy-ui?id=${resDraft.data.id}&load=local`, {
            method: 'open',
            target: '_blank',
          });
        }
      } catch (error) {
        console.error('做同款失败:', error);
      } finally {
        setIsMaking(false);
      }
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      showSuccessToast('链接已复制，快去分享吧');
    });
  };

  // const handleDownload = async (url: string, filename: string) => {
  const handleDownload = async (url: string) => {
    // try {
    //   await downloadUrlAsFile(url, filename);
    // } catch (error) {
    //   console.error('Download failed:', error);
    //   showErrorToast('下载失败，请重试');
    // }
    window.open(url, '_blank');
  };

  return {
    isMaking,
    handleLike: () => isLoginPermit(handleLike),
    handleFork: () => isLoginPermit(handleFork),
    handleMakeSame: () => isLoginPermit(handleMakeSame),
    handleShare,
    handleDownload: (url: string) =>
      // handleDownload: (url: string, filename: string) =>
      // isLoginPermit(() => handleDownload(url, filename)),
      isLoginPermit(() => handleDownload(url)),
  };
}
