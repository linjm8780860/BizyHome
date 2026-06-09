'use client';

import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  modelzooService,
  PriceTableResponse,
  PriceCell,
  Benefit,
} from '@/services/modelzooService';
import { useUserStore } from '@/store/userStore';
import { getUserLevelName } from '@/utils/enums';
import { Loader2 } from 'lucide-react';
import { CoinIcon } from '@/components/playground/components/CoinIcon';

const BENEFIT_DISPLAY_ORDER = ['rpd', 'rph', 'rpm'];

function getBenefitEntries(benefit?: Benefit): { key: string; value: number | undefined }[] {
  if (!benefit) return [];
  const entries: { key: string; value: number | undefined }[] = [];
  // 先放固定顺序的 rpd/rph/rpm
  for (const key of BENEFIT_DISPLAY_ORDER) {
    entries.push({ key, value: benefit[key] });
  }
  // 再放其它的 key
  for (const [key, value] of Object.entries(benefit)) {
    if (!BENEFIT_DISPLAY_ORDER.includes(key)) {
      entries.push({ key: key.toUpperCase(), value });
    }
  }
  return entries;
}

interface PriceTabProps {
  endpoint: string;
}

function formatBenefitValue(val: number | undefined): string {
  if (val === undefined) return '--';
  return val === -1 ? '∞' : String(val);
}

function renderPriceCell(cell: PriceCell) {
  if (cell.variable_name === 'price') {
    const amount = cell.amount || 1;
    const unitName = cell.unit_name || '';
    return (
      <span className="inline-flex items-center gap-[4px] text-[14px] font-medium text-slate-100">
        <CoinIcon type={2} size={14} />
        {cell.value_str}/{amount === 1 ? unitName : `${amount}${unitName}`}
      </span>
    );
  }
  return (
    <span className="text-[14px] font-medium text-slate-100 whitespace-pre-line">
      {cell.value_str}
    </span>
  );
}

export default function PriceTab({ endpoint }: PriceTabProps) {
  const [data, setData] = useState<PriceTableResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const { metadata: userMetadata } = useUserStore();

  useEffect(() => {
    setLoading(true);
    modelzooService
      .getPriceTable(endpoint)
      .then(res => setData(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [endpoint]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400">
        <Loader2 className="w-[24px] h-[24px] animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400">暂无价格信息</div>
    );
  }

  const hasTable = data.price_table?.columns?.length > 0 && data.price_table?.cells?.length > 0;
  const benefitEntries = getBenefitEntries(data.benefit);

  return (
    <div className="h-full overflow-y-auto scrollbar-custom flex flex-col gap-[32px] py-[16px]">
      {/* 价格表 */}
      <div className="flex flex-col gap-[18px] px-[16px]">
        <div className="border border-slate-800 rounded-[8px] overflow-hidden">
          {/* 标题行 */}
          <div className="h-[52px] flex items-center px-[20px] border-b border-slate-800 rounded-t-[8px]">
            <span className="text-[16px] font-medium text-slate-100">价格表</span>
          </div>

          {!hasTable ? (
            <div className="py-[16px] px-[20px]">
              <span className="text-[14px] font-medium text-slate-100">
                {data.price_table?.simple_price_text || '暂无价格信息'}
              </span>
            </div>
          ) : (
            <div>
              {/* 列标题行 */}
              <div className="flex items-center bg-slate-800">
                {data.price_table.columns.map((col, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 flex items-center justify-center h-[52px] px-[16px] border-b border-slate-800`}
                  >
                    <span className="text-[14px] font-medium text-slate-100">
                      {col.field_label}
                    </span>
                  </div>
                ))}
              </div>
              {/* 数据行 */}
              {data.price_table.cells.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className="flex items-center border-b border-slate-800 last:border-b-0"
                >
                  {row.map((cell, cellIdx) => (
                    <div
                      key={cellIdx}
                      className="flex-1 flex items-start justify-center py-[16px] px-[16px]"
                    >
                      {renderPriceCell(cell)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 附加说明 */}
        {data.price_table?.additional_price_text && (
          <div className="flex items-start gap-[4px]">
            <span className="text-[12px] text-[#FF4D4F] mt-[2px]">*</span>
            <span
              className="text-[12px] font-medium text-slate-200 leading-[20px] whitespace-pre"
              style={{ tabSize: 8 }}
            >
              {data.price_table.additional_price_text
                .replace(/\\n/g, '\n')
                .replace(/\\t/g, '\t')
                .replace(/\\r/g, '\r')}
            </span>
          </div>
        )}
      </div>

      {/* 附加说明表格（markdown） */}
      {data.price_table?.additional_table && (
        <div className="flex flex-col gap-[18px] px-[16px]">
          <div className="border border-slate-800 rounded-[8px] overflow-hidden">
            <div className="h-[52px] flex items-center px-[20px] border-b border-slate-800 rounded-t-[8px]">
              <span className="text-[16px] font-medium text-slate-100">附加说明</span>
            </div>
            <div className="px-[20px] py-[16px] price-tab-markdown">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  table({ children }) {
                    return (
                      <div className="w-full overflow-x-auto my-[8px]">
                        <table className="w-full border-collapse text-[14px]">{children}</table>
                      </div>
                    );
                  },
                  thead({ children }) {
                    return <thead className="bg-slate-800">{children}</thead>;
                  },
                  th({ children }) {
                    return (
                      <th className="border border-slate-700 px-[12px] py-[8px] text-left text-slate-100 font-medium">
                        {children}
                      </th>
                    );
                  },
                  td({ children }) {
                    return (
                      <td className="border border-slate-700 px-[12px] py-[8px] text-slate-300">
                        {children}
                      </td>
                    );
                  },
                  p({ children }) {
                    return (
                      <p className="text-[14px] leading-[22px] text-slate-300 mb-[8px]">
                        {children}
                      </p>
                    );
                  },
                }}
              >
                {data.price_table.additional_table}
              </ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      {/* 权益 */}
      <div className="flex flex-col gap-[10px] px-[16px]">
        <div className="border border-slate-800 rounded-[8px] overflow-hidden">
          {/* 标题行 - 底部对齐 */}
          <div className="h-[52px] flex items-end pb-[12px] px-[20px] border-b border-slate-800 rounded-t-[8px]">
            <span className="text-[16px] font-medium text-slate-100 leading-none">权益</span>
            <span className="text-[12px] font-normal text-slate-400 ml-[4px] leading-none">
              ({getUserLevelName(userMetadata?.level)}套餐)
            </span>
          </div>
          {/* 权益内容 */}
          <div className="py-[16px] px-[20px]">
            <span className="text-[12px] font-normal text-slate-400 mb-[8px] block">API并发数</span>
            <div className="border border-slate-800 rounded-[8px] overflow-hidden">
              {benefitEntries.map(({ key, value }, idx) => (
                <div
                  key={key}
                  className={`flex items-center ${idx > 0 ? 'border-t border-slate-800' : ''}`}
                >
                  <div className="w-[80px] flex items-center h-[44px] px-[16px] bg-slate-800">
                    <span className="text-[14px] font-medium text-slate-100">
                      {key.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 flex items-center justify-center h-[44px] px-[16px]">
                    <span className="text-[14px] font-medium text-slate-100">
                      {formatBenefitValue(value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
