'use client';
import React from 'react';
import { getProcessedImageUrl, stripMarkdownAndHtml } from '@/utils/utils';

export interface DynamicItemProps {
  avatar?: string;
  name: string;
  updateTime: string;
  typeTag?: string;
  title: string;
  description: string;
  coverImage?: string;
  isVideo?: boolean;
  relatedSubNames?: string[];
  relatedSubType?: string;
  onClick?: () => void;
  onUserClick?: () => void;
}

const DynamicItem = ({
  avatar,
  name,
  updateTime,
  typeTag,
  title,
  description,
  coverImage,
  isVideo,
  relatedSubNames,
  relatedSubType,
  onClick,
  onUserClick,
}: DynamicItemProps) => {
  const isVideoFile = (url?: string) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    const videoExts = ['.mp4', '.webm', '.mov', '.avi', '.flv', '.mkv', '.m4v'];
    return videoExts.some(ext => lower.includes(ext));
  };

  const getCoverSrc = (url?: string) => {
    const defaultUrl = 'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp';
    if (!url) return defaultUrl;

    // 对于视频资源，使用阿里 OSS 的截图接口获取首帧作为缩略图
    const needsSnapshot = isVideoFile(url) || isVideo;
    if (needsSnapshot) {
      const snapshotParam = 'x-oss-process=video/snapshot,t_000,w_720,f_jpg';
      return url.includes('?') ? `${url}&${snapshotParam}` : `${url}?${snapshotParam}`;
    }

    // 对图片资源使用公共方法添加 OSS 处理参数
    return getProcessedImageUrl(url, 'common');
  };
  return (
    <div
      onClick={onClick}
      className="group w-full max-w-[800px] bg-[#0e1729] transition-colors duration-300 rounded-[24px] p-6 mb-5 cursor-pointer"
    >
      {/* 头部信息 */}
      <div className="flex items-center gap-3 mb-4">
        <div
          onClick={e => {
            e.stopPropagation();
            onUserClick?.();
          }}
          className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
        >
          <img
            src={avatar || 'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'}
            className="w-full h-full object-cover"
            alt={name}
          />
        </div>
        <div className="flex flex-col">
          <div
            onClick={e => {
              e.stopPropagation();
              onUserClick?.();
            }}
            className="text-[#FFFFFF] text-[16px] font-semibold leading-tight cursor-pointer hover:text-blue-400 transition-colors"
          >
            {name}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[#94A3B8] text-[12px]">{updateTime}</span>
            <span className="text-[#94A3B8] text-[12px]">发布了</span>
            {typeTag && (
              <span className="px-2 py-0.5 rounded-lg bg-[#312e81]/30 border border-[#4338ca]/30 text-[#a5b4fc] text-[12px] font-medium">
                {typeTag}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 动态内容详情 */}
      <div className="flex h-[132px] rounded-[16px] overflow-hidden">
        {/* 左侧封面图 */}
        <div className="relative w-[198px] flex-shrink-0 bg-slate-900">
          <img src={getCoverSrc(coverImage)} className="w-full h-full object-cover" alt={title} />
          {isVideo && (
            <div className="absolute top-2 right-2 w-6 h-6 rounded-full border border-white/60 bg-black/40 flex items-center justify-center">
              <svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M8 5L3 8V2L8 5Z" fill="white" />
              </svg>
            </div>
          )}
          {relatedSubNames && relatedSubNames.length > 0 && relatedSubType !== 'Application' && (
            <div className="group/tag absolute bottom-2 right-2 px-2 py-0.5 rounded-sm bg-black/60 text-[10px] text-white backdrop-blur-[2px] cursor-default z-10">
              {relatedSubNames.length > 1 ? `${relatedSubNames.length}个版本` : relatedSubNames[0]}
              {relatedSubNames.length > 1 && (
                <div className="hidden group-hover/tag:block absolute bottom-full right-0 mb-1 w-max max-w-[150px] p-2 rounded bg-black/80 backdrop-blur-md text-white z-20">
                  <div className="flex flex-col gap-1 max-h-[100px] overflow-y-auto">
                    {relatedSubNames.map((name, index) => (
                      <div key={index} className="text-[10px] leading-tight">
                        {name}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 右侧说明区域 */}
        <div className="flex-1 bg-[#1e293b] group-hover:bg-[#334155] px-6 py-4 flex flex-col justify-center transition-colors duration-300">
          <h4 className="text-[#FFFFFF] text-[17px] font-bold mb-2 line-clamp-1">{title}</h4>
          <p className="text-[#94A3B8] text-[13px] line-clamp-2 leading-relaxed break-all">
            {stripMarkdownAndHtml(description)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default DynamicItem;
