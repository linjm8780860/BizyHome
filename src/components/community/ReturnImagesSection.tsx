'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { Creation } from '@/types/creations';
import { cn } from '@/lib/utils';
import { useContainerSize, useColumns } from '@/components/pc/creation/useResponsive';
import { useMasonry } from '@/components/pc/creation/useMasonry';
import MasonryItem from '@/components/pc/creation/MasonryItem';
import { WorkItem } from '@/services/workSquareService';

interface ReturnImagesSectionProps {
  bizyModelVersionId: number | string;
}

export default function ReturnImagesSection({ bizyModelVersionId }: ReturnImagesSectionProps) {
  const [loading, setLoading] = useState(false);
  const [creations, setCreations] = useState<Creation[]>([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Masonry Grid Configuration
  const { width: containerWidth } = useContainerSize(containerRef);
  const columns = useColumns(containerWidth);
  const gap = 16;

  // Transform creations to Masonry items
  const masonryItems = useMemo(() => {
    return creations.map(c => ({
      ...c,
      width: c.objects?.[0]?.width || 1024,
      height: c.objects?.[0]?.height || 1024,
      owner: c.owner ||
        c.original_owner || { owner_id: '', owner_name: 'Unknown', owner_avatar: '' },
    })) as unknown as (WorkItem & { width: number; height: number })[];
  }, [creations]);

  const { positions, totalHeight } = useMasonry(
    masonryItems,
    {
      containerWidth: containerWidth - gap,
      columns,
      gap,
    },
    bizyModelVersionId.toString()
  );

  const fetchReturnImages = async (page: number) => {
    if (!bizyModelVersionId) return;

    try {
      setLoading(true);
      const res = await clientFetch(
        `/x/v1/creations/bizy_model_version/${bizyModelVersionId}?current=${page}&page_size=100&sort=Recommend`
      );
      if (res.data) {
        const list = Array.isArray(res.data) ? res.data : res.data.list || [];

        if (page === 1) {
          setCreations(list);
        } else {
          setCreations(prev => [...prev, ...list]);
        }

        // Check if there are more items
        // Assuming page_size is 100, if we get less than 100 items, it's the last page
        if (list.length < 100) {
          setHasMore(false);
        } else {
          setHasMore(true);
        }
      }
      setHasFetched(true);
    } catch (error) {
      console.error('Failed to fetch return images:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    setHasMore(true);
    fetchReturnImages(1);
  }, [bizyModelVersionId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loading && hasFetched) {
          const nextPage = currentPage + 1;
          setCurrentPage(nextPage);
          fetchReturnImages(nextPage);
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [hasMore, loading, hasFetched, currentPage, bizyModelVersionId]);

  return (
    <div className="w-full mt-8 mb-12" ref={containerRef} id="return-images-section">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <div className="w-1 h-6 bg-purple-500 rounded-full" />
          返图区
        </h2>
      </div>

      <div className="min-h-[200px] transition-all duration-300">
        {loading && !hasFetched ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500" />
          </div>
        ) : creations.length > 0 ? (
          <>
            <div
              className={cn(
                'relative w-full transition-opacity duration-500',
                containerWidth > 0 ? 'opacity-100' : 'opacity-0'
              )}
              style={{ height: totalHeight }}
            >
              {masonryItems.map(item => {
                const pos = positions.get(item.id);
                if (!pos) return null;
                return (
                  <MasonryItem
                    key={item.id}
                    item={item}
                    isVisible={true}
                    style={{
                      width: pos.width,
                      height: pos.height,
                      transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
                    }}
                  />
                );
              })}
            </div>
            <div ref={loadMoreRef} className="h-10 w-full flex justify-center items-center mt-4">
              {loading && hasFetched && (
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-purple-500" />
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-40 text-gray-500">
            <p>暂无返图</p>
          </div>
        )}
      </div>
    </div>
  );
}
