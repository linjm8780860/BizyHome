'use client';
import React, { useRef, useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { getProcessedImageUrl } from '@/utils/utils';
import { formatToWebp, imageToOss } from '@/components/common/upload/imageToOss';
import { useUserspaceStore } from '@/store/userspaceStore';
import { Loader2, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';

import defaultBanner from '@/assets/images/user_space/space_background.webp';

interface BannerUploadProps {
  userId: string;
  currentBanner: string;
  isOwner: boolean;
}

export default function BannerUpload({ userId, currentBanner, isOwner }: BannerUploadProps) {
  const { toast } = useToast();
  const { updateBanner } = useUserspaceStore();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // 验证文件大小 (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: '文件过大',
        description: '图片大小不能超过 10MB',
        variant: 'destructive',
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // 验证文件类型
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.type)) {
      toast({
        title: '格式错误',
        description: '仅支持 JPG, PNG, WebP 格式',
        variant: 'destructive',
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    try {
      // 压缩为 WebP
      const { file: compressedFile } = await formatToWebp(file);

      // 上传到 OSS，传正确的 file_type: user/userId
      const { url } = await imageToOss(compressedFile, `users/${userId}`);

      // 更新 Banner
      const success = await updateBanner(userId, url);

      if (success) {
        toast({
          title: '更新成功',
          description: '个人空间背景图已更新',
          className: 'bg-green-500/60 text-white border-green-600',
        });
      } else {
        throw new Error('更新失败');
      }
    } catch (error) {
      console.error('Upload banner failed:', error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRestoreDefault = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isUploading) return;

    setIsUploading(true);
    try {
      const defaultUrl =
        'https://storage.bizyair.cn/img/20260519/yYyitEckldxYoLM3n8C2ksXrFqfFhcZL.webp';

      // 更新 Banner
      const success = await updateBanner(userId, defaultUrl);

      if (success) {
        toast({
          title: '已恢复默认',
          description: '个人空间背景图已恢复',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 2000,
        });
      } else {
        throw new Error('更新失败');
      }
    } catch (error) {
      console.error('Restore default banner failed:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleClick = () => {
    if (isOwner && !isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // 拼接 CDN 处理参数
  const bannerCdnUrl = getProcessedImageUrl(currentBanner, 'banner') || defaultBanner.src;

  return (
    <div
      className={cn(
        'relative w-full h-[198px] bg-cover bg-center bg-no-repeat group overflow-hidden',
        isOwner ? 'cursor-pointer' : ''
      )}
      style={{
        backgroundImage: `url(${bannerCdnUrl})`,
        backgroundColor: '#1e1e2e',
      }}
      onClick={handleClick}
    >
      {/* 默认背景图作为 fallback */}
      {!currentBanner && (
        <img
          src={defaultBanner.src}
          alt="Default Banner"
          className="absolute inset-0 w-full h-full object-cover -z-10"
        />
      )}

      {isOwner && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/jpg"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* 悬浮蒙层 */}
          <div
            className={cn(
              'absolute inset-0 bg-[#020617]/60 transition-opacity duration-300 flex flex-col items-center justify-center text-white',
              isUploading ? 'opacity-100 z-20' : 'opacity-0 group-hover:opacity-100'
            )}
          >
            {isUploading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                <span className="text-sm font-medium">上传中...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 rounded-full bg-white/10 backdrop-blur-sm">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="relative">
                  <span className="text-base font-medium">点击更换背景图</span>
                  <span
                    className="absolute left-full ml-3  top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    onClick={handleRestoreDefault}
                  >
                    恢复默认
                  </span>
                </div>
                <span className="text-xs text-gray-300">
                  建议尺寸 3000x420px，支持 JPG/PNG/WebP
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
