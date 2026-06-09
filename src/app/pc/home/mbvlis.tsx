'use client';

import { useResponsiveContainerGrid } from '@/hooks/useResponsiveContainerGrid';
import CustomImage, { isVideoFile } from '@/components/pc/models/customImage';
import { useRouter } from 'next/navigation';
import VTooltip from '@/components/pc/models/vTooltip';
import McpItem from '@/app/pc/search/components/McpItem';
import { Video } from 'lucide-react';

export default function Mbvlis({ title, data, type }: any) {
  const {
    containerRef,
    gridCols,
    itemWidth: imageWidth,
    layoutReady,
  } = useResponsiveContainerGrid({
    capWideColumnsAtFour: type === 'mcps',
    gapPx: 16,
  });
  const router = useRouter();

  // 计算 item 高度（基于图片 3:4 比例）
  const itemHeight = Math.floor(imageWidth * 1.3333);

  // 获取图片 URL
  const getImageUrl = (item: any) => {
    // 尝试多种可能的图片字段
    if (item?.versions?.[0]?.cover_urls) {
      return item.versions[0].cover_urls;
    }
    if (item?.cover_urls) {
      return item.cover_urls;
    }
    if (item?.cover_url) {
      return item.cover_url;
    }
    if (item?.image) {
      return item.image;
    }
    if (item?.picUrl) {
      return item.picUrl;
    }
    return null;
  };

  // 判断是否是视频文件
  const checkIsVideo = (imageUrl: any) => {
    if (!imageUrl) return false;
    const picUrl = Array.isArray(imageUrl) && imageUrl.length > 0 ? imageUrl[0] : imageUrl;
    if (!picUrl) return false;
    const fullUrl =
      typeof picUrl === 'string' && picUrl.startsWith('https')
        ? picUrl
        : `https://bizyair-prod.oss-cn-shanghai.aliyuncs.com${picUrl}`;
    return isVideoFile(fullUrl);
  };

  return (
    <div className="pt-[80px] pb-[26px]">
      <div className="flex">
        <h3 className="text-[28px] font-medium shrink-0 pr-4">{title.title}</h3>
        <p className="text-base mt-2 w-full flex justify-between items-center text-slate-400">
          <span>{title.hint}</span>
          <span
            onClick={() => router.push(title.router)}
            className="cursor-pointer font-bold text-slate-400 hover:text-white"
          >
            探索更多 &gt;
          </span>
        </p>
      </div>
      <div
        ref={containerRef}
        className={`mt-6 transition-opacity duration-150 ${layoutReady ? 'opacity-100' : 'opacity-0'}`}
      >
        {data?.list && data.list.length > 0 && (
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
            }}
          >
            {data.list.slice(0, gridCols * (type === 'mcps' ? 3 : 2)).map((item: any) => {
              if (type === 'mcps') {
                return (
                  <McpItem
                    key={item.id}
                    server={item}
                    onClick={(id: string) => {
                      window.open(`/community/mcp/${id}`, '_blank');
                    }}
                  />
                );
              }

              const imageUrl = getImageUrl(item);
              const isVideo = checkIsVideo(imageUrl);

              return (
                <div
                  key={item.id}
                  className="group cursor-pointer overflow-hidden rounded-lg bg-gray-900/30 hover:bg-gray-900/50 transition-colors"
                  onClick={() => {
                    const basePath = '/community';
                    const routeMap: Record<string, string> = {
                      applications: 'app',
                      workflows: 'models/publicity',
                      models: 'models/publicity',
                      mcps: 'mcp',
                      default: 'models',
                    };

                    const modelType = routeMap[type] || routeMap.default;
                    window.open(`${basePath}/${modelType}/${item.id}`, '_blank');
                  }}
                >
                  <div className="relative overflow-hidden" style={{ height: `${itemHeight}px` }}>
                    <CustomImage
                      picUrl={imageUrl}
                      alt={item.name || '图片'}
                      width={imageWidth}
                      height={itemHeight}
                      className="object-cover w-full h-full"
                    />
                    {false && isVideo && (
                      <div className="absolute bottom-[14px] right-4 z-20 pointer-events-none">
                        <Video className="w-6 h-6 text-white/60" />
                      </div>
                    )}

                    {/* Type 标签 */}
                    {item.type && (
                      <div className="absolute left-2 top-3 flex items-center justify-start z-10 text-white font-inter text-sm font-normal bg-[#25252566] backdrop-blur-sm px-[10px] py-1 rounded-[20px]">
                        <span>{item.type}</span>
                        {item.versions?.[0]?.base_model &&
                          item.type !== 'Application' &&
                          item.type !== 'Workflow' &&
                          item.type !== 'Other' &&
                          item.versions[0].base_model !== 'Other' && (
                            <>
                              <span
                                className="w-[1px] h-[22px] opacity-25 bg-white mx-[6px]"
                                style={{ boxShadow: 'inset -0.6px 0 0 0 #000' }}
                              />
                              <span className="text-xs">{item.versions[0].base_model}</span>
                            </>
                          )}
                      </div>
                    )}

                    {/* 底部渐变遮罩和名称 */}
                    {item.name && (
                      <div className="p-4 absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent">
                        <h3 className="text-white mb-2 w-full flex items-center">
                          <VTooltip content={item.name}>
                            <span className="truncate text-ellipsis overflow-hidden min-w-0 flex-1">
                              {item.name}
                            </span>
                          </VTooltip>
                        </h3>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
