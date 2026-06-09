'use client';

import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ModelDetail } from '@/services/modelzooService';
import aiDocsIcon from '@/assets/images/file-ai-doc.svg';
import { generateApiMarkdown } from './utils/apiDocUtils';
import { MarkdownRenderer } from './MarkdownRenderer';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import GithubSlugger from 'github-slugger';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface ApiDocsTabProps {
  detail: ModelDetail;
}

interface TocItem {
  level: number;
  text: string;
  id: string;
}

const SCROLL_SPY_OFFSET_PX = 30;
type ApiDocsPlatform = 'python' | 'js' | 'cURL';
const aiDocsIconSrc = typeof aiDocsIcon === 'string' ? aiDocsIcon : aiDocsIcon.src;

function encodeModelZooEndpoint(endpoint: string): string {
  return endpoint
    .split('/')
    .filter(Boolean)
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

function normalizePlatform(value: string | null): ApiDocsPlatform {
  if (value === 'python') return 'python';
  if (value === 'javascript' || value === 'js') return 'js';
  if (value === 'curl' || value === 'cURL') return 'cURL';
  return 'python';
}

function toLangParam(platform: ApiDocsPlatform): 'python' | 'javascript' | 'curl' {
  if (platform === 'python') return 'python';
  if (platform === 'js') return 'javascript';
  return 'curl';
}

export default function ApiDocsTab({ detail }: ApiDocsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [currentPlatform, setCurrentPlatform] = useState<ApiDocsPlatform>(() =>
    normalizePlatform(searchParams.get('lang'))
  );
  const [activeId, setActiveId] = useState<string>('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const scrollTickingRef = useRef(false);
  const scrollSpySuppressedRef = useRef(false);
  const pendingScrollToCleanupRef = useRef<(() => void) | null>(null);

  const markdown = useMemo(() => generateApiMarkdown(detail), [detail]);

  const tocData = useMemo(() => {
    const ids: string[] = [];
    const rawToc: TocItem[] = [];
    const slugger = new GithubSlugger();

    const lines = markdown.split('\n');
    let insideCodeBlock = false;

    lines.forEach(line => {
      if (line.trimStart().startsWith('```')) {
        insideCodeBlock = !insideCodeBlock;
        return;
      }
      if (insideCodeBlock) return;

      const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
      if (!headingMatch) return;

      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const id = slugger.slug(text);

      // 与 generateApiMarkdown 一致：章节为 ##，小节为 ###
      if (level === 2 || level === 3) {
        ids.push(id);
        rawToc.push({ level, text, id });
      }
    });

    const groups: { parent: TocItem; children: TocItem[] }[] = [];
    let currentGroup: { parent: TocItem; children: TocItem[] } | null = null;

    rawToc.forEach(item => {
      if (item.level === 2) {
        currentGroup = { parent: item, children: [] };
        groups.push(currentGroup);
      } else if (item.level === 3 && currentGroup) {
        currentGroup.children.push(item);
      }
    });

    return { groups, ids };
  }, [markdown]);

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    tocData.groups.forEach(g => {
      initial[g.parent.id] = true;
    });
    setExpandedGroups(initial);
  }, [tocData.groups]);

  useEffect(() => {
    const nextPlatform = normalizePlatform(searchParams.get('lang'));
    setCurrentPlatform(prev => (prev === nextPlatform ? prev : nextPlatform));
  }, [searchParams]);

  const updateActiveFromScroll = useCallback(() => {
    if (scrollSpySuppressedRef.current) return;

    if (tocData.ids.length === 0) return;

    // 全页滚动模式下，视口的可用区域从顶部 52px（紧贴 DetailTabs 底部）开始
    const lineY = 52 + SCROLL_SPY_OFFSET_PX;

    let nextActive = '';
    for (const id of tocData.ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= lineY) {
        nextActive = id;
      }
    }
    if (nextActive === '' && tocData.ids[0]) {
      nextActive = tocData.ids[0];
    }
    if (nextActive) {
      setActiveId(prev => (prev === nextActive ? prev : nextActive));
    }
  }, [tocData.ids]);
  useEffect(() => {
    const onScroll = () => {
      if (scrollTickingRef.current) return;
      scrollTickingRef.current = true;
      requestAnimationFrame(() => {
        scrollTickingRef.current = false;
        updateActiveFromScroll();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true, capture: true });

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        updateActiveFromScroll();
      });
    });
    const inner = document.getElementById('doc-content-inner');
    if (inner) ro.observe(inner);

    requestAnimationFrame(() => {
      updateActiveFromScroll();
    });

    return () => {
      pendingScrollToCleanupRef.current?.();
      pendingScrollToCleanupRef.current = null;
      window.removeEventListener('scroll', onScroll, { capture: true } as EventListenerOptions);
      ro.disconnect();
    };
  }, [updateActiveFromScroll, currentPlatform]);

  useEffect(() => {
    if (!activeId) return;
    const escaped =
      typeof CSS !== 'undefined' && CSS.escape
        ? CSS.escape(activeId)
        : activeId.replace(/"/g, '\\"');
    const el = document.querySelector<HTMLElement>(`[data-toc-item="${escaped}"]`);
    if (el) {
      const container = el.closest('.scrollbar-custom') as HTMLElement;
      if (container) {
        const containerTop = container.scrollTop;
        const containerRect = container.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const elTopRel = elRect.top - containerRect.top + containerTop;
        const targetScrollTop = elTopRel - containerRect.height / 2 + elRect.height / 2;
        container.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
      }
    }
  }, [activeId]);

  const scrollToId = (id: string) => {
    pendingScrollToCleanupRef.current?.();
    pendingScrollToCleanupRef.current = null;

    setActiveId(id);
    scrollSpySuppressedRef.current = true;

    const element = document.getElementById(id);

    if (!element) {
      scrollSpySuppressedRef.current = false;
      return;
    }

    // 寻找最近的拥有 overflow-y: auto 或 scroll 的滚动容器
    let scrollContainer: HTMLElement | Window = window;
    let curr = element.parentElement;
    while (curr && curr !== document.body) {
      const style = window.getComputedStyle(curr);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        scrollContainer = curr;
        break;
      }
      curr = curr.parentElement;
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cleanupListeners = () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (scrollContainer === window) {
        window.removeEventListener('scrollend', onScrollEnd, {
          capture: true,
        } as EventListenerOptions);
      } else {
        (scrollContainer as HTMLElement).removeEventListener('scrollend', onScrollEnd);
      }
      pendingScrollToCleanupRef.current = null;
    };

    const finishScrollToNavigation = () => {
      cleanupListeners();
      scrollSpySuppressedRef.current = false;
      updateActiveFromScroll();
    };

    const onScrollEnd = () => {
      finishScrollToNavigation();
    };

    pendingScrollToCleanupRef.current = cleanupListeners;

    if (scrollContainer === window) {
      window.addEventListener('scrollend', onScrollEnd, { passive: true, capture: true });
      const elementRect = element.getBoundingClientRect();
      // 此时外层 main-scroll-area 是真正的 scrollContainer，计算其对应的 offset。
      // 吸顶的 DetailTabs 底部距离 main-scroll-area 顶部为 52px。
      // 所以我们直接从 element 当前距视口顶部的相对距离，加上 window.scrollY，再减去 52px 的遮挡及 24px 间距。
      // 注：因为我们在全局滚动，如果 main-scroll-area 不是 window，window.scrollTo 的逻辑可能需要针对外层容器调整。
      const targetTop = window.scrollY + elementRect.top - 64 - 52 - 24;
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    } else {
      (scrollContainer as HTMLElement).addEventListener('scrollend', onScrollEnd, {
        passive: true,
      });
      const containerRect = (scrollContainer as HTMLElement).getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      // 目标距顶部距离 = 当前 scrollTop + 元素相对容器的 top - 遮挡区域(52px) - 间距(24px)
      const targetTop =
        (scrollContainer as HTMLElement).scrollTop +
        (elementRect.top - containerRect.top) -
        52 -
        24;
      (scrollContainer as HTMLElement).scrollTo({ top: targetTop, behavior: 'smooth' });
    }

    timeoutId = setTimeout(finishScrollToNavigation, 1000);
  };

  const toggleGroup = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedGroups(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePlatformChange = useCallback(
    (nextPlatform: ApiDocsPlatform) => {
      setCurrentPlatform(nextPlatform);

      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.set('lang', toLangParam(nextPlatform));
      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const llmDocHref = `/llms/modelzoo/${encodeModelZooEndpoint(detail.endpoint)}?lang=${toLangParam(
    currentPlatform
  )}`;

  return (
    <div className="flex flex-row flex-nowrap justify-start items-start w-full bg-[rgba(2,6,23,1)] relative">
      <aside className="sticky top-[52px] flex h-[calc(100vh-116px)] w-[328px] shrink-0 flex-col flex-nowrap border-r border-[rgba(15,23,42,1)] bg-[rgba(2,6,23,0.3)] pr-[8px] pb-[32px] pl-[8px]">
        <div className="flex w-full shrink-0 flex-col items-center justify-start">
          <div className="mb-[24px] flex h-[44px] w-full flex-row flex-nowrap items-center justify-between rounded-[99px] bg-[rgba(2,6,23,0.3)] pl-[16px] pr-[16px]">
            <span className="font-['PingFang_SC'] text-[16px] font-semibold text-[rgba(241,245,249,1)]">
              目录
            </span>
            <div className="flex flex-row flex-nowrap items-center gap-[8px]">
              <TooltipProvider>
                <Tooltip delayDuration={100}>
                  <TooltipTrigger asChild>
                    <a
                      href={llmDocHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="AI 文档 Markdown，适合直接发给大模型"
                      className="flex h-[36px] w-[72px] shrink-0 items-center justify-center rounded-[4px] border border-slate-800 bg-cover bg-center bg-no-repeat transition-all hover:shadow-[0_0_18px_rgba(22,100,255,0.35)]"
                      style={{ backgroundImage: `url(${aiDocsIconSrc})` }}
                    >
                      <span className="sr-only">AI 文档 Markdown，适合直接发给大模型</span>
                    </a>
                  </TooltipTrigger>
                  <TooltipContent className="z-50 rounded-lg border-none bg-slate-800 px-3 py-1.5 text-xs text-white shadow-xl">
                    Markdown文档，适合直接发给大模型
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <div className="relative group">
                <div className="flex h-[36px] cursor-pointer items-center rounded-[8px] border border-slate-800 bg-[rgba(15,23,42,1)] px-[12px] transition-colors hover:border-slate-600">
                  <span className="mr-[4px] text-[14px] text-[rgba(241,245,249,1)]">
                    {currentPlatform === 'python'
                      ? 'Python'
                      : currentPlatform === 'js'
                        ? 'JavaScript'
                        : 'cURL'}
                  </span>
                  <ChevronDown className="h-[14px] w-[14px] text-slate-400" />
                </div>
                {/* top-full 要紧贴触发器，间隔用内层 pt-1，避免 mt 造成空隙导致移入菜单时 group-hover 断开 */}
                <div className="absolute top-full right-0 z-20 hidden group-hover:block">
                  <div className="pt-1">
                    <div className="w-[120px] rounded-lg border border-slate-700 bg-[rgba(15,23,42,1)] shadow-2xl">
                      <button
                        type="button"
                        onClick={() => handlePlatformChange('python')}
                        className="w-full rounded-t-lg px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
                      >
                        Python
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlatformChange('js')}
                        className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
                      >
                        JavaScript
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlatformChange('cURL')}
                        className="w-full rounded-b-lg px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
                      >
                        cURL
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="scrollbar-custom flex min-h-0 flex-1 flex-col gap-[4px] overflow-y-auto">
          {tocData.groups.map(group => (
            <div key={group.parent.id} className="flex flex-col">
              <button
                type="button"
                data-toc-item={group.parent.id}
                onClick={() => scrollToId(group.parent.id)}
                className={cn(
                  'w-full h-[44px] rounded-[4px] flex flex-row flex-nowrap justify-between items-center px-[16px] transition-all border-l-2 text-left',
                  activeId === group.parent.id
                    ? 'border-[rgba(110,41,246,1)] bg-[rgba(110,41,246,0.1)] text-[rgba(241,245,249,1)]'
                    : 'border-transparent bg-transparent text-[rgba(148,163,184,1)] hover:bg-[rgba(2,6,23,0.5)]'
                )}
              >
                <span className="font-['PingFang_SC'] text-[16px] font-semibold truncate flex-1 pr-2">
                  {group.parent.text}
                </span>
                <div
                  className="w-[24px] h-[24px] flex-shrink-0 flex justify-center items-center hover:bg-white/10 rounded-full transition-colors"
                  onClick={e => toggleGroup(e, group.parent.id)}
                >
                  {expandedGroups[group.parent.id] ? (
                    <ChevronDown className="w-[16px] h-[16px]" />
                  ) : (
                    <ChevronRight className="w-[16px] h-[16px]" />
                  )}
                </div>
              </button>

              {expandedGroups[group.parent.id] && (
                <div className="flex flex-col mt-[2px] gap-[2px]">
                  {group.children.map(child => (
                    <button
                      key={child.id}
                      type="button"
                      data-toc-item={child.id}
                      onClick={() => scrollToId(child.id)}
                      className={cn(
                        'w-full h-[40px] flex items-center pl-[32px] transition-all border-l-2 text-left',
                        activeId === child.id
                          ? 'border-[rgba(110,41,246,1)] text-[rgba(241,245,249,1)] bg-[rgba(110,41,246,0.15)]'
                          : 'border-transparent text-[rgba(241,245,249,1)] hover:bg-[rgba(110,41,246,0.05)]'
                      )}
                    >
                      <span className="font-['PingFang_SC'] text-[14px] font-medium truncate">
                        {child.text}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>

      <main className="flex-1 bg-[rgba(2,6,23,1)] pb-[32px]" id="doc-content">
        <div
          className="max-w-[1064px] mx-auto rounded-[16px] border border-[rgba(15,23,42,1)] px-[48px] bg-[rgba(2,6,23,0.5)]"
          id="doc-content-inner"
        >
          <MarkdownRenderer content={markdown} currentPlatform={currentPlatform} />
        </div>
      </main>
    </div>
  );
}
