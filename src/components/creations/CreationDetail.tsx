'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { creationsService } from '@/services/creationsService';
import { Creation, CreationObject } from '@/types/creations';
import { CarouselApi } from '@/components/common/ui/carousel';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { Button } from '@/components/ui/button';
import { vConfirm } from '@/components/common/ui/vConfirm';
import PublishWorkModal from '@/components/personal_space/PublishWorkModal';
import { useUserStore } from '@/store/userStore';
import { downloadFilesAsZip } from '@/utils/batchDownload';
import { format } from 'date-fns';
import { formatCompactNumber } from '@/utils/utils';
import { eventManager } from '@/lib/eventManager';
import type { SsrFetchError } from '@/lib/ssrFetch';

import DetailSkeleton from './detail/DetailSkeleton';
import PreviewSection from './detail/PreviewSection';
import InfoPanel from './detail/InfoPanel';
import { useCreationActions } from './detail/useCreationActions';

interface CreationDetailProps {
  id: number;
  isModal?: boolean;
  initialCreation?: Creation | null;
  initialError?: SsrFetchError;
}

function getCreationErrorMessage(error?: SsrFetchError) {
  if (!error) return '未找到该作品';
  if (error.status === 0) return '作品详情加载失败，请稍后重试';
  if (error.status === 401 || error.status === 403) return '作品不存在或暂无访问权限';
  if (error.status === 404) return '未找到该作品';
  return '作品不存在或暂无访问权限';
}

export default function CreationDetail({
  id,
  isModal = false,
  initialCreation,
  initialError,
}: CreationDetailProps) {
  const [creation, setCreation] = useState<Creation | null>(initialCreation ?? null);
  const [notFound, setNotFound] = useState(Boolean(initialError));
  const [errorMessage, setErrorMessage] = useState(getCreationErrorMessage(initialError));
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);

  const router = useRouter();
  const { metadata: currentUser } = useUserStore();
  const { isMaking, handleLike, handleFork, handleMakeSame, handleShare, handleDownload } =
    useCreationActions(creation, setCreation);

  useEffect(() => {
    if (isModal) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isModal]);

  const fetchDetail = useCallback(async () => {
    try {
      setNotFound(false);
      const res = await creationsService.getCreationDetail(id);
      if (res?.data) {
        setCreation(res.data);
      } else {
        setCreation(null);
        setNotFound(true);
        setErrorMessage(getCreationErrorMessage(res?.code === 401 ? { status: 401 } : undefined));
      }
    } catch (error) {
      console.error('Failed to fetch creation detail', error);
      setCreation(null);
      setNotFound(true);
      setErrorMessage(getCreationErrorMessage({ status: 0 }));
    }
  }, [id]);

  const idRef = useRef(id);

  useEffect(() => {
    const idChanged = idRef.current !== id;
    idRef.current = id;

    if (idChanged) {
      setCurrent(0);
      setApi(undefined);
    }

    if (initialError) {
      setCreation(null);
      setNotFound(true);
      setErrorMessage(getCreationErrorMessage(initialError));
      return;
    }

    if (initialCreation) {
      setCreation(initialCreation);
      setNotFound(false);
      return;
    }

    if (idChanged) {
      setCreation(null);
      setNotFound(false);
    }

    if (id) {
      fetchDetail();
    }
  }, [id, fetchDetail, initialError, initialCreation]);

  useEffect(() => {
    if (!api) return;
    setCurrent(api.selectedScrollSnap());

    api.on('select', () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  const handleClose = useCallback(() => {
    if (isModal) {
      const url = new URL(window.location.href);
      if (url.searchParams.has('creationId')) {
        url.searchParams.delete('creationId');
        const newSearch = url.searchParams.toString();
        router.replace(`${url.pathname}${newSearch ? `?${newSearch}` : ''}`, {
          scroll: false,
        });
      } else {
        router.back();
      }
    } else {
      router.push('/creation?path=creation');
    }
  }, [isModal, router]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [handleClose]);

  const handleEdit = useCallback(() => {
    setShowEditModal(true);
  }, []);

  const handleDelete = useCallback(async () => {
    const res = await vConfirm('确认删除该作品吗？作品删除后无法恢复。');
    if (res) {
      try {
        const response = await creationsService.deleteCreation(id);
        if (response.success || response.code === 20000) {
          showSuccessToast('删除作品成功');
          eventManager.emit('creation:delete', { id });
          handleClose();
        }
      } catch (error) {
        console.error('Failed to delete creation', error);
      }
    }
  }, [id, handleClose]);

  if (notFound) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-screen bg-[#020617] text-white">
        <p className="text-xl text-slate-400">{errorMessage}</p>
        <Button onClick={handleClose} variant="ghost" className="mt-4 text-purple-400">
          关闭
        </Button>
      </div>
    );
  }

  if (!creation) {
    return <DetailSkeleton onClose={handleClose} />;
  }

  const images: Partial<CreationObject>[] = creation.objects?.length
    ? creation.objects
    : creation.image_url
      ? [{ key: creation.image_url }]
      : creation.cover_url
        ? [{ key: creation.cover_url }]
        : [];

  const owner = creation.owner || creation.original_owner;
  const workflow = creation.resources_used?.workflow;
  const webapp = creation.resources_used?.webapp;
  const models = creation.resources_used?.models || [];
  const isOwner = creation.source === 'my';

  const handleFollowChange = (followed: boolean) => {
    setCreation(prev => {
      if (!prev) return prev;
      const updated = { ...prev };
      if (prev.owner) {
        updated.owner = { ...prev.owner, followed };
      }
      if (prev.original_owner) {
        updated.original_owner = { ...prev.original_owner, followed };
      }
      return updated;
    });
  };

  const getImageUrl = (key: string) => {
    if (!key) return '';
    if (key.startsWith('http')) return key;
    const baseUrl = creation?.content_url || '';
    return baseUrl.endsWith('/') ? `${baseUrl}${key}` : `${baseUrl}/${key}`;
  };

  const onDownloadClick = async () => {
    const hasMultipleImages = images.length > 1;
    if (hasMultipleImages) {
      try {
        const files = images
          .map((img, index) => {
            if (!img.key) return null;
            // 去除参数，下载原图
            const url = getImageUrl(img.key).split('?')[0];
            // 获取正确的文件扩展名，忽略参数
            const cleanKey = img.key.split('?')[0];
            const ext = cleanKey.split('.').pop() || 'png';

            const filename = creation.name
              ? `${creation.name}_${index + 1}.${ext}`
              : `creation_${creation.id}_${index + 1}.${ext}`;
            return { url, filename };
          })
          .filter((f): f is { url: string; filename: string } => f !== null);
        if (files.length === 0) {
          showErrorToast('没有可下载的文件');
          return;
        }
        await downloadFilesAsZip(
          files,
          `${creation.name || `creation_${creation.id}`}_${format(new Date(), 'yyyyMMdd_HHmmss')}.zip`,
          (progress: any) => {
            console.log(`Downloading: ${progress.completed}/${progress.total}`);
          }
        );
        showSuccessToast('批量下载完成');
      } catch (error) {
        console.error('Batch download failed:', error);
        showErrorToast('批量下载失败，请重试');
      }
    } else {
      const currentImg = images[current];
      if (!currentImg || !currentImg.key) {
        showErrorToast('无效的资源链接');
        return;
      }
      // 去除参数，下载原图
      const url = getImageUrl(currentImg.key).split('?')[0];
      // 获取正确的文件扩展名，忽略参数
      // const cleanKey = currentImg.key.split('?')[0];
      // const ext = cleanKey.split('.').pop() || 'png';

      // const filename = creation.name
      //   ? `${creation.name}_${current + 1}.${ext}`
      //   : `creation_${creation.id}_${current + 1}.${ext}`;

      handleDownload(url);
    }
  };

  return (
    <div className="flex w-full h-full bg-[#020617] overflow-hidden relative">
      <PreviewSection
        creation={creation}
        images={images}
        current={current}
        api={api}
        setApi={setApi}
        onClose={handleClose}
        onDownload={onDownloadClick}
        onShare={handleShare}
        onFork={handleFork}
        onLike={handleLike}
        onEdit={isOwner ? handleEdit : undefined}
        onDelete={isOwner ? handleDelete : undefined}
        getImageUrl={getImageUrl}
        formatCount={formatCompactNumber}
      />

      <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-[#5270A1]/30 to-transparent flex-shrink-0" />

      <InfoPanel
        creation={creation}
        owner={owner}
        webapp={webapp}
        workflow={workflow}
        models={models}
        isMaking={isMaking}
        onMakeSame={handleMakeSame}
        onFollowChange={handleFollowChange}
        formatCount={formatCompactNumber}
      />

      {isOwner && currentUser && (
        <PublishWorkModal
          open={showEditModal}
          onOpenChange={setShowEditModal}
          userId={currentUser.id}
          mode="edit"
          creationId={id}
          onSuccess={() => fetchDetail()}
        />
      )}
    </div>
  );
}
