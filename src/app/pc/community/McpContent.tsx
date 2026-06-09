'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import Image from 'next/image';
import { debounce } from '@/utils/utils';
import { formatCoinAmount } from '@/lib/utils';
// import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
// import { useUserStore } from '@/store/userStore';
import iconamoonSearchLight from '@/assets/images/iconamoon--search-light.svg';
import mcpIcon from '@/assets/images/MCP.svg';
import { ThumbsUp, GitFork, Play } from 'lucide-react';
// import { useSearchParams } from 'next/navigation';
import NoMoreData from '@/components/common/NoMoreData';

interface McpServer {
  id: string;
  name: string;
  description: string;
  intro?: string;
  user_name: string;
  user_avatar: string;
  created_at: string;
  updated_at: string;
  call_count: number;
  fork_count: number;
  like_count: number;
  star_count: number;
  tags: string[];
  icon?: string;
  counter?: {
    forked_count: number;
    liked_count: number;
    used_count?: number;
  };
}

interface McpContentProps {
  mode: 'my' | 'my_fork' | 'publicity';
}

export default function McpContent({ mode }: McpContentProps) {
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  // const [totalCount, setTotalCount] = useState(0);
  const [sortBy, setSortBy] = useState('Recently');
  const [hasMore, setHasMore] = useState(true);

  // 滚动加载相关引用
  const containerRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  // const { metadata } = useUserStore();
  // const searchParams = useSearchParams();

  const debouncedSearch = useCallback(
    debounce((searchKeyword: string) => {
      setKeyword(searchKeyword);
      setCurrentPage(1);
    }, 500),
    []
  );

  const fetchMcpServers = async (page: number = 1, reset: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        current: page.toString(),
        page_size: pageSize.toString(),
        sort: sortBy,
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
      loadingRef.current = false; // 重置加载状态
    }
  };

  // 监听滚动事件，实现无限滚动加载
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current || !hasMore || loadingRef.current || loading) return;

      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

      // 滚动到距离底部200px时自动加载更多
      if (scrollHeight - scrollTop - clientHeight < 200) {
        loadingRef.current = true;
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
  }, [hasMore, currentPage, loading]);

  const handleSearch = (value: string) => {
    debouncedSearch(value);
  };

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleMcpClick = (mcpId: string) => {
    window.open(`/community/mcp/${mcpId}`, '_blank');
  };

  useEffect(() => {
    fetchMcpServers(1, true);
  }, [mode, keyword, sortBy]);
  // 如果容器内容不足以出现滚动条，自动加载下一页直到填满或没有更多
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const tryLoadMore = () => {
      if (!hasMore || loadingRef.current || loading) return;
      // 内容高度小于或等于容器高度时触发下一页加载
      if (el.scrollHeight <= el.clientHeight + 1) {
        loadingRef.current = true;
        const nextPage = currentPage + 1;
        setCurrentPage(nextPage);
        fetchMcpServers(nextPage, false);
      }
    };

    // 立即尝试一次，随后监测容器尺寸变化以决定是否继续加载
    tryLoadMore();

    // 使用 ResizeObserver 在容器尺寸或内容变化时重试
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        tryLoadMore();
      });
      ro.observe(el);
    }

    return () => {
      if (ro) ro.disconnect();
    };
  }, [mcpServers, hasMore, loading, currentPage]);

  const StatItem = ({ icon, count }: { icon: any; count?: number; alt: string }) => (
    <div className="bg-slate-800 rounded-full py-1 px-2 flex items-center gap-1 min-w-[40px]">
      {icon}
      <span className="text-xs">{formatCoinAmount(count ?? 0)}</span>
    </div>
  );

  const getModeTitle = () => {
    switch (mode) {
      case 'my':
        return '我的MCP';
      case 'my_fork':
        return '我收藏的MCP';
      case 'publicity':
        return 'MCP服务器';
      default:
        return 'MCP服务器';
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-white">
        <p className="text-red-400 mb-4">{error}</p>
        <Button onClick={() => fetchMcpServers(1, true)} variant="outline">
          重试
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full box-border flex flex-col overflow-hidden text-white">
      {/* 头部 */}
      <div className="flex-shrink-0 py-4">
        <div className="flex items-center gap-4 pr-6">
          <h3 className="font-bold text-xl w-32">{getModeTitle()}</h3>
          <div className="flex items-center flex-1">
            <div className="relative flex-1">
              <Input
                type="text"
                placeholder="搜索MCP服务器..."
                className="pl-8 pr-4 py-2 bg-slate-900 text-white rounded-full w-[70%] min-w-[300px]"
                onChange={e => handleSearch(e.target.value)}
              />
              <Image
                className="absolute left-3 top-1/2 -translate-y-1/2"
                src={iconamoonSearchLight}
                alt="search"
                width={20}
                height={20}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-slate-900 py-[2px] rounded">
              <Select value={sortBy} onValueChange={handleSortChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="排序" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Recently">最近</SelectItem>
                  <SelectItem value="Most Used">最多使用</SelectItem>
                  <SelectItem value="Most Forked">最多收藏</SelectItem>
                  <SelectItem value="Most Liked">最多点赞</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* 内容区域 */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-custom py-6 pr-4"
      >
        {loading && mcpServers.length === 0 ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
          </div>
        ) : mcpServers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400">
            <p className="text-lg mb-2">暂无MCP服务器</p>
            <p className="text-sm">尝试调整搜索条件或发布新的MCP服务器</p>
          </div>
        ) : (
          <>
            {/* MCP服务器网格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {mcpServers.map(server => (
                <div
                  key={server.id}
                  className="bg-slate-900 rounded-lg p-4 hover:bg-slate-800 transition-colors cursor-pointer border border-slate-700 flex flex-col h-full"
                  onClick={() => handleMcpClick(server.id)}
                >
                  {/* 图标和名称 */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center">
                      {server.icon && server.icon.startsWith('https') ? (
                        <img
                          src={server.icon}
                          alt={server.name}
                          width={32}
                          height={32}
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <Image src={mcpIcon} alt="MCP图标" width={24} height={24} />
                      )}
                    </div>
                    <h3 className="text-lg font-semibold truncate flex-1" title={server.name}>
                      {server.name}
                    </h3>
                  </div>

                  {/* 简介 */}
                  <p className="text-slate-400 text-sm mb-3 line-clamp-2 flex-1">
                    {server.intro || '暂无简介'}
                  </p>

                  {/* 统计信息 */}
                  <div className="flex items-center gap-2 mt-auto">
                    <StatItem
                      icon={<ThumbsUp className="w-3 h-3" />}
                      count={server.counter?.liked_count || 0}
                      alt="点赞数"
                    />
                    <StatItem
                      icon={<GitFork className="w-3 h-3" />}
                      count={server.counter?.forked_count || 0}
                      alt="收藏数"
                    />
                    <StatItem
                      icon={<Play className="w-3 h-3" />}
                      count={server.counter?.used_count || 0}
                      alt="调用数"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 加载状态提示 */}
            {loading && mcpServers.length > 0 && (
              <div className="flex justify-center mt-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
              </div>
            )}

            {!hasMore && mcpServers.length > 0 && <NoMoreData />}
          </>
        )}
      </div>
    </div>
  );
}
