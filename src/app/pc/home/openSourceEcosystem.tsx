'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import type { OpenSourceProjectResp } from '@/types/openSourceProject';
import OpenSourceCard from '@/components/pc/openSource/OpenSourceCard';
import { useResponsiveContainerGrid } from '@/hooks/useResponsiveContainerGrid';

const MAX_CARDS_LARGE = 8;
const MAX_CARDS_SMALL = 6;
/** 单列（一行一个卡片）时首页最多展示数量 */
const MAX_CARDS_SINGLE_COLUMN = 3;
/** 本区块一行最多列数（再宽也不超过 4 列） */
const MAX_ROW_COLUMNS = 4;

const HOME_DISPLAY_LIMIT = MAX_CARDS_LARGE;

function getSafeList(res: any): OpenSourceProjectResp[] {
  return (res?.data?.list as OpenSourceProjectResp[]) || [];
}

export default function OpenSourceEcosystem() {
  const { containerRef, gridCols, layoutReady } = useResponsiveContainerGrid();
  const [list, setList] = useState<OpenSourceProjectResp[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    clientFetch('/x/v1/open_source_project', {
      method: 'GET',
      param: { current: 1, page_size: HOME_DISPLAY_LIMIT },
    })
      .then(res => {
        setList(getSafeList(res));
      })
      .catch(() => {
        setList([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const rowCols = Math.min(gridCols, MAX_ROW_COLUMNS);
  const maxVisible =
    rowCols === 1 ? MAX_CARDS_SINGLE_COLUMN : rowCols >= 4 ? MAX_CARDS_LARGE : MAX_CARDS_SMALL;
  const displayList = useMemo(() => (list || []).slice(0, maxVisible), [list, maxVisible]);

  const isEmpty = useMemo(() => !isLoading && (list || []).length === 0, [isLoading, list]);

  return isEmpty ? null : (
    <section className="min-w-0 pr-8 pt-[80px] pb-[26px]">
      <div className="min-w-0 rounded-2xl bg-gradient-to-b from-slate-950 to-slate-950/60 px-10 py-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-[28px] font-medium text-slate-50">BizyAir 生态社区</h3>
            <p className="text-base mt-2 text-slate-400">
              众多优秀的项目基于 BizyAir API 二次开发，BizyAir 为 AIGC
              社区提供稳定、强大、快速、智能的底层能力。
            </p>
          </div>
          <Link
            className="shrink-0 cursor-pointer font-bold flex items-center gap-2 text-slate-400 hover:text-white mt-2"
            href="/open-source"
          >
            <span>查看更多</span>&gt;
          </Link>
        </div>

        <div
          ref={containerRef}
          className={`mt-10 min-w-0 transition-opacity duration-150 ${layoutReady ? 'opacity-100' : 'opacity-0'}`}
        >
          {isLoading ? (
            <div className="rounded-lg bg-slate-900/30 border border-slate-800/60 py-12 flex items-center justify-center">
              <p className="text-slate-400 text-base">加载中...</p>
            </div>
          ) : (
            <div
              className="grid gap-6 min-w-0"
              style={{
                gridTemplateColumns: `repeat(${rowCols}, 1fr)`,
              }}
            >
              {displayList.map(item => (
                <OpenSourceCard key={item.id} item={item} className="w-full min-w-0" />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
