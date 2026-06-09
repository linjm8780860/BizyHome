'use client';

import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { OpenSourceProjectResp } from '@/types/openSourceProject';
import placeholderIcon from '@/assets/images/open-source/null-item.webp';

// 变换加载图片组件 在低网速的情况下 加载占位图
function ProgressiveImage({
  src,
  alt,
  placeholder,
  className,
}: {
  src: string;
  alt: string;
  placeholder: string;
  className?: string;
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* 占位图：当原图未加载完成时显示，或者作为底层背景 */}
      <img
        src={hasError ? placeholder : placeholder}
        alt={alt}
        className={`${className} transition-opacity duration-300 ${
          isLoaded ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* 真实大图 */}
      <img
        src={hasError ? placeholder : src}
        alt={alt}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`${className} absolute top-0 left-0 transition-opacity duration-500 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

interface OpenSourceCardProps {
  item: OpenSourceProjectResp;
  className?: string;
}

export default function OpenSourceCard({ item, className = 'w-[420px]' }: OpenSourceCardProps) {
  return (
    <a
      href={item?.link || '#'}
      target={item?.link ? '_blank' : undefined}
      rel={item?.link ? 'noopener noreferrer' : undefined}
      className={`${className} group flex flex-col h-[215px] rounded-lg bg-slate-900 hover:bg-slate-800 cursor-pointer transition-all duration-200 ease-in-out hover:shadow-[0_4px_12px_rgba(0,0,0,0.3)] py-4`}
    >
      <div className="flex justify-start items-stretch gap-1.5 px-3">
        <span className="w-1 h-[18px] bg-[#6E29F6] rounded-full shrink-0" />
        <span className="inline-flex items-center justify-center gap-2.5 px-2 py-0.5 bg-slate-800 rounded-[20px] shrink-0">
          <span className="text-xs leading-[17px] font-light text-slate-300">
            {item?.type || '应用插件'}
          </span>
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-between px-3 mt-5">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="w-[45px] h-[45px] rounded-lg bg-slate-950/40 grid place-items-center shrink-0">
              {/* 修改后的图标加载逻辑 */}
              <ProgressiveImage
                src={item?.icon || placeholderIcon.src}
                placeholder={placeholderIcon.src}
                alt={item?.name || 'icon'}
                className="w-[45px] h-[45px] object-contain rounded-md"
              />
            </div>

            <div className="min-w-0 flex-1 flex flex-col overflow-hidden">
              <h4 className="text-[17px] leading-5 font-bold text-slate-100 truncate">
                {item?.name}
              </h4>
              <p className="text-xs leading-[17px] font-normal text-slate-500 mt-1 truncate">
                {item?.author}
              </p>
            </div>
          </div>

          <div>
            {item?.intro ? (
              <p
                className="
                text-[14px]
                leading-[23px]
                font-medium
                text-slate-500
                break-words
                overflow-hidden
                text-ellipsis
                line-clamp-2
              "
              >
                {item?.intro}
              </p>
            ) : (
              <p className="text-[14px] leading-[23px] font-medium text-slate-500/60">
                该项目无简介...
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <span className="w-6 h-6 rounded-full bg-slate-800/50 grid place-items-center">
            <ArrowRight className="w-4 h-4 text-white" />
          </span>
        </div>
      </div>
    </a>
  );
}
