import React, { useState, forwardRef, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ImageUploadProps extends React.InputHTMLAttributes<HTMLInputElement> {
  previewUrl?: string;
  onFileChange?: (file: File | null) => void;
  aspectRatio?: 'square' | '16:9' | '4:3' | 'free';
  maxSizeMB?: number;
}

const ImageUpload = forwardRef<HTMLInputElement, ImageUploadProps>(
  ({ className, previewUrl, onFileChange, aspectRatio = 'free', maxSizeMB = 5, ...props }, ref) => {
    const [preview, setPreview] = useState<string | null>(previewUrl || null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 计算图片容器的类名
    const getContainerClassName = () => {
      const baseClasses =
        'relative border-2 border-dashed rounded-lg flex flex-col items-center justify-center overflow-hidden bg-background';
      let aspectClasses = 'w-full';

      switch (aspectRatio) {
        case 'square':
          aspectClasses += ' aspect-square';
          break;
        case '16:9':
          aspectClasses += ' aspect-video';
          break;
        case '4:3':
          aspectClasses += ' aspect-4/3';
          break;
        default:
          aspectClasses += ' min-h-[200px]';
          break;
      }

      // 如果有预览，使用不同的边框样式
      const borderClasses = preview ? 'border-border' : 'border-primary/20 hover:border-primary/50';

      return cn(baseClasses, aspectClasses, borderClasses, className);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;

      // 重置错误状态
      setError(null);

      if (file) {
        // 验证文件类型
        if (!file.type.startsWith('image/')) {
          setError('请上传图片文件');
          return;
        }

        // 验证文件大小
        if (file.size > maxSizeMB * 1024 * 1024) {
          setError(`图片大小不能超过 ${maxSizeMB}MB`);
          return;
        }

        // 创建预览URL
        const imageUrl = URL.createObjectURL(file);
        setPreview(imageUrl);

        // 回调函数
        if (onFileChange) {
          onFileChange(file);
        }
      } else {
        setPreview(null);
        if (onFileChange) {
          onFileChange(null);
        }
      }
    };

    const handleClearImage = () => {
      setPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (onFileChange) {
        onFileChange(null);
      }
    };

    const triggerFileInput = () => {
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    };

    return (
      <div className="space-y-2 w-full">
        <div className={getContainerClassName()}>
          {preview ? (
            <>
              <div className="relative w-full h-full">
                <Image
                  src={preview}
                  alt="图片预览"
                  fill
                  className="object-contain"
                  onLoad={() => {
                    // 图片加载后释放之前的对象URL，避免内存泄漏
                    if (preview !== previewUrl) {
                      URL.revokeObjectURL(preview);
                    }
                  }}
                />
              </div>
              <div className="absolute top-2 right-2 flex gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={triggerFileInput}>
                  更换
                </Button>
                <Button type="button" size="sm" variant="destructive" onClick={handleClearImage}>
                  删除
                </Button>
              </div>
            </>
          ) : (
            <div className="p-6 text-center" onClick={triggerFileInput}>
              <svg
                className="mx-auto h-12 w-12 text-muted-foreground"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="mt-2 text-sm font-medium text-primary">点击上传图片</p>
              <p className="mt-1 text-xs text-muted-foreground">
                支持 JPG, PNG, GIF 等格式，最大 {maxSizeMB}MB
              </p>
            </div>
          )}

          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
            ref={node => {
              // 同时设置forwardRef和useRef
              if (typeof ref === 'function') {
                ref(node);
              } else if (ref) {
                ref.current = node;
              }
              fileInputRef.current = node;
            }}
            {...props}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }
);

ImageUpload.displayName = 'ImageUpload';

export { ImageUpload };
