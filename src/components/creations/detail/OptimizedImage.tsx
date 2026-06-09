'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Box } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
}
//处理图片组件
const OptimizedImage = React.memo(({ src, alt, priority, className }: OptimizedImageProps) => {
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);

    const image = imageRef.current;
    if (!image || !src) {
      setIsLoaded(false);
      return;
    }

    if (image.complete) {
      setIsLoaded(image.naturalWidth > 0);
      setHasError(image.naturalWidth === 0);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full bg-white/5 text-slate-500 rounded-2xl">
        <Box className="w-12 h-12 mb-2 opacity-20" />
        <p className="text-xs">图片加载失败</p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative w-full h-full flex items-center justify-center overflow-hidden rounded-lg',
        className
      )}
    >
      {!isLoaded && (
        <div className="absolute inset-0 bg-white/[0.03] animate-pulse flex items-center justify-center">
          <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
        </div>
      )}
      <img
        ref={imageRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        className={cn(
          isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95',
          'w-full h-full object-contain transition-all duration-300 ease-out'
        )}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />
    </div>
  );
});

OptimizedImage.displayName = 'OptimizedImage';

export default OptimizedImage;
