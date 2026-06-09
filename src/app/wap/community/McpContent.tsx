'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { debounce } from '@/utils/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';

import iconamoonSearchLight from '@/assets/images/iconamoon--search-light.svg';
import NoMoreData from '@/components/common/NoMoreData';
import McpCard from './components/McpCard';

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
  const router = useRouter();
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [sortBy, setSortBy] = useState('Recently');
  const [hasMore, setHasMore] = useState(true);

  // 滚动加载相关引用
  const containerRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  // 搜索防抖
  const debouncedSearch = useCallback(
    debounce((searchKeyword: string) => {
      setKeyword(searchKeyword);
      setCurrentPage(1);
    }, 500),
    []
  );

  // 获取 MCP 数据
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
        setMcpServers(prev => {
          const merged = reset || page === 1 ? newServers : [...prev, ...newServers];
          const uniqueMap = new Map();
          merged.forEach((item: McpServer) => {
            uniqueMap.set(item.id, item);
          });
          const deduped = Array.from(uniqueMap.values());
          return deduped;
        });
        setHasMore(newServers.length === pageSize);
      }
    } catch (err: any) {
      setError(err.message || '获取MCP服务器列表失败');
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  // 监听滚动事件，实现无限滚动加载
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current || !hasMore || loadingRef.current || loading) return;

      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

      // 滚动到距离底部100px时自动加载更多
      if (scrollHeight - scrollTop - clientHeight < 100) {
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
    router.push(`/community/mcp/${mcpId}`);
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
      if (el.scrollHeight <= el.clientHeight + 1) {
        loadingRef.current = true;
        const nextPage = currentPage + 1;
        setCurrentPage(nextPage);
        fetchMcpServers(nextPage, false);
      }
    };

    tryLoadMore();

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

  // McpCard已移出至单独文件复用

  // 最终的主体结构 - 单 return 保证
  const renderMainContent = () => {
    return (
      <div className="h-full flex flex-col bg-[#020617] text-white">
        {/* 头部导航区域 */}
        <div className="flex-shrink-0 px-4 py-3 flex items-center justify-between border-b border-[#1e293b]">
          <h3 className="font-bold text-base text-slate-100">MCP服务器</h3>
        </div>

        {/* 搜索与过滤工具栏 */}
        <div className="flex-shrink-0 px-4 py-2 flex items-center gap-2 bg-[#020617]">
          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="搜索MCP服务器..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#0f172a] text-white border-[#334155] rounded-full w-full placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-purple-500"
              onChange={e => handleSearch(e.target.value)}
            />
            <Image
              className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-70"
              src={iconamoonSearchLight}
              alt="search"
              width={14}
              height={14}
            />
          </div>
          <div className="bg-[#0f172a] border border-[#334155] rounded-md h-[28px] flex items-center px-1 text-xs">
            <Select value={sortBy} onValueChange={handleSortChange}>
              <SelectTrigger className="border-none bg-transparent h-full px-2 py-0 text-xs w-[80px] focus:ring-0 focus:ring-offset-0">
                <SelectValue placeholder="排序" className="text-xs" />
              </SelectTrigger>
              <SelectContent className="bg-[#0f172a] border-[#334155] text-white text-xs">
                <SelectItem value="Recently" className="text-xs">
                  最近
                </SelectItem>
                <SelectItem value="Most Used" className="text-xs">
                  最多使用
                </SelectItem>
                <SelectItem value="Most Forked" className="text-xs">
                  最多收藏
                </SelectItem>
                <SelectItem value="Most Liked" className="text-xs">
                  最多点赞
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 滚动内容区 */}
        <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-3">
          {error ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 py-12">
              <p className="text-sm mb-3 text-red-400 font-semibold">{error}</p>
              <button
                onClick={() => fetchMcpServers(1, true)}
                className="px-4 py-1.5 text-xs bg-slate-900 border border-[#334155] rounded-lg text-slate-300 font-medium hover:bg-slate-800"
              >
                重试
              </button>
            </div>
          ) : loading && mcpServers.length === 0 ? (
            <div className="flex justify-center items-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          ) : mcpServers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 py-12">
              <p className="text-sm mb-1 text-slate-300">暂无MCP服务器</p>
              <p className="text-xs text-slate-500">尝试调整搜索条件</p>
            </div>
          ) : (
            <>
              {/* 网格卡片布局 */}
              <div className="grid grid-cols-2 gap-3 pb-4">
                {mcpServers.map(server => (
                  <McpCard key={server.id} server={server} onClick={handleMcpClick} />
                ))}
              </div>

              {/* 加载中状态 */}
              {loading && mcpServers.length > 0 && (
                <div className="flex justify-center py-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-purple-500"></div>
                </div>
              )}

              {/* 到底提示 */}
              {!hasMore && mcpServers.length > 0 && <NoMoreData />}
            </>
          )}
        </div>
      </div>
    );
  };

  return renderMainContent();
}
