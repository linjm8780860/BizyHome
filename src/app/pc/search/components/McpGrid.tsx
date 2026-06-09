'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import McpItem from './McpItem';
import { McpServer } from '@/app/pc/community/types';
import { useRouter } from 'next/navigation';
import NoMoreData from '@/components/common/NoMoreData';

interface McpGridProps {
  keyword: string;
  mode?: 'my' | 'my_fork' | 'publicity';
  onItemClick?: (id: string) => void;
  containerRef?: React.RefObject<HTMLDivElement>;
}

export default function McpGrid({
  keyword,
  mode = 'publicity',
  onItemClick,
  containerRef: externalContainerRef,
}: McpGridProps) {
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const router = useRouter();
  const internalContainerRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const containerRef = externalContainerRef || internalContainerRef;

  const fetchMcpServers = useCallback(
    async (page: number = 1, reset: boolean = false) => {
      if (loadingRef.current) return;

      try {
        if (page === 1) {
          setLoading(true);
        }
        setError(null);
        loadingRef.current = true;

        const params: any = {
          current: page.toString(),
          page_size: pageSize.toString(),
          sort: 'Recently',
        };

        if (keyword.trim()) {
          params.keyword = encodeURIComponent(keyword.trim());
        }

        const response = await clientFetch(`/x/v1/mcp_servers/${mode}`, {
          method: 'GET',
          param: params,
        });

        if (response?.data) {
          const newServers = response.data.list || [];

          if (reset || page === 1) {
            setMcpServers(newServers);
          } else {
            setMcpServers(prev => [...prev, ...newServers]);
          }

          setHasMore(newServers.length === pageSize);
        }
      } catch (err: any) {
        setError(err.message || '获取MCP服务器列表失败');
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    },
    [keyword, mode, pageSize]
  );

  // 监听滚动事件，实现无限滚动加载
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current || !hasMore || loadingRef.current || loading) return;

      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

      // 滚动到距离底部200px时自动加载更多
      if (scrollHeight - scrollTop - clientHeight < 200) {
        const nextPage = currentPage + 1;
        setCurrentPage(nextPage);
        fetchMcpServers(nextPage, false);
      }
    };

    const currentContainer = containerRef.current;
    if (currentContainer) {
      currentContainer.addEventListener('scroll', handleScroll);
    }

    return () => {
      if (currentContainer) {
        currentContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, [hasMore, currentPage, loading, fetchMcpServers]);

  // 当 keyword 变化时重新获取数据
  useEffect(() => {
    setCurrentPage(1);
    setMcpServers([]);
    fetchMcpServers(1, true);

    router.replace(`/search?keyword=${keyword}`);
  }, [keyword, mode]);

  const handleMcpClick = (mcpId: string) => {
    if (onItemClick) {
      onItemClick(mcpId);
    } else {
      window.open(`/community/mcp/${mcpId}`, '_blank');
    }
  };

  // 如果使用内部容器，需要添加滚动容器样式
  const content = (
    <>
      {loading && mcpServers.length === 0 ? (
        <div className="flex justify-center items-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-full text-red-400">
          <p className="text-lg mb-2">{error}</p>
        </div>
      ) : mcpServers.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-slate-400">
          <p className="text-lg mb-2">暂无MCP服务器</p>
          <p className="text-sm">尝试调整搜索条件或发布新的MCP服务器</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {mcpServers.map(server => (
              <McpItem key={server.id} server={server} onClick={handleMcpClick} />
            ))}
          </div>

          {loading && mcpServers.length > 0 && (
            <div className="flex justify-center mt-8">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          )}

          {!hasMore && mcpServers.length > 0 && <NoMoreData />}
        </>
      )}
    </>
  );

  // 如果提供了外部容器引用，只返回内容；否则返回带容器的内容
  if (externalContainerRef) {
    return content;
  }

  return (
    <div
      ref={internalContainerRef}
      className="flex-1 overflow-y-auto scrollbar-custom"
      style={{ height: '100%' }}
    >
      {content}
    </div>
  );
}
