import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { X, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  modelzooService,
  PriceTableResponse,
  Benefit,
  PriceCell,
} from '@/services/modelzooService';
import { useUserStore } from '@/store/userStore';
import { getUserLevelName } from '@/utils/enums';
import { CoinIcon } from '@/components/playground/components/CoinIcon';

const BENEFIT_DISPLAY_ORDER = ['rpd', 'rph', 'rpm'];

function getBenefitEntries(benefit?: Benefit): { key: string; value: number | undefined }[] {
  if (!benefit) return [];
  const entries: { key: string; value: number | undefined }[] = [];
  // 先放固定顺序的 rpd/rph/rpm
  for (const key of BENEFIT_DISPLAY_ORDER) {
    entries.push({ key, value: benefit[key] });
  }
  for (const [key, value] of Object.entries(benefit)) {
    if (!BENEFIT_DISPLAY_ORDER.includes(key)) {
      entries.push({ key: key.toUpperCase(), value });
    }
  }
  return entries;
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
      <span className="inline-flex items-center gap-[4px] font-['Inter'] text-[14px] text-[rgba(241,245,249,1)]">
        <CoinIcon type={2} size={14} />
        {cell.value_str}/{amount === 1 ? unitName : `${amount}${unitName}`}
      </span>
    );
  }
  return (
    <span className="font-['Inter'] text-[14px] text-[rgba(241,245,249,1)] whitespace-pre-line text-center">
      {cell.value_str}
    </span>
  );
}

/** 任意页面只要持有标准模型 API 的 endpoint 即可复用（与 ModelZoo 列表项字段一致） */
interface PricingDialogProps {
  endpoint: string | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function PricingDialog({ endpoint, open, onOpenChange }: PricingDialogProps) {
  const [data, setData] = useState<PriceTableResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const { metadata: userMetadata } = useUserStore();

  useEffect(() => {
    if (open && endpoint) {
      setLoading(true);
      modelzooService
        .getPriceTable(endpoint)
        .then(res => {
          setData(res.data);
        })
        .catch(err => {
          console.error('Fetch price table failed:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setData(null);
    }
  }, [open, endpoint]);

  const hasTable =
    data?.price_table?.columns?.length &&
    data?.price_table?.cells?.length &&
    data.price_table.columns.length > 0 &&
    data.price_table.cells.length > 0;

  const benefitEntries = getBenefitEntries(data?.benefit);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-[760px] p-0 bg-[#0F172A] border-none rounded-[16px] overflow-hidden"
        hideCloseButton={true}
      >
        <DialogHeader className="pt-[40px] px-[40px] pb-[32px] flex flex-row justify-between items-center space-y-0">
          <DialogTitle className="font-['PingFang_SC'] text-[24px] text-[rgba(241,245,249,1)] font-medium leading-[32px]">
            价格与权益
          </DialogTitle>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="border-0 bg-transparent p-0 text-[rgba(241,245,249,0.8)] shadow-none outline-none ring-0 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-0"
          >
            <X size={32} strokeWidth={1.5} />
          </button>
        </DialogHeader>

        <div className="px-[40px] pb-[40px] max-h-[60vh] overflow-y-auto scrollbar-custom">
          {loading ? (
            <div className="h-[200px] flex justify-center items-center text-[rgba(148,163,184,1)]">
              <Loader2 className="w-[24px] h-[24px] animate-spin" />
            </div>
          ) : (
            <div className="flex flex-col gap-y-6">
              {/* 价格表 */}
              <div className="flex flex-col gap-y-3">
                <div className="rounded-[12px] border border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,0.5)] overflow-hidden">
                  <div className="h-[56px] flex items-center px-[24px] border-b border-[rgba(30,41,59,1)]">
                    <span className="font-['PingFang_SC'] text-[18px] text-[rgba(241,245,249,1)] font-medium">
                      价格表
                    </span>
                  </div>

                  <div className="p-0">
                    {!hasTable ? (
                      <div className="h-[72px] flex items-center px-[24px]">
                        <span className="text-[16px] text-[rgba(241,245,249,1)] font-normal">
                          {data?.price_table?.simple_price_text || '暂无价格信息'}
                        </span>
                      </div>
                    ) : (
                      <div className="w-full">
                        <div className="flex items-center bg-[rgba(30,41,59,0.4)]">
                          {data.price_table.columns.map((col, idx) => (
                            <div
                              key={idx}
                              className="flex-1 flex items-center justify-center h-[48px] px-[16px] border-b border-[rgba(30,41,59,1)]"
                            >
                              <span className="font-['PingFang_SC'] text-[14px] text-[rgba(241,245,249,1)] font-medium">
                                {col.field_label}
                              </span>
                            </div>
                          ))}
                        </div>
                        {data.price_table.cells.map((row, rowIdx) => (
                          <div
                            key={rowIdx}
                            className="flex items-center border-b border-[rgba(30,41,59,1)] last:border-b-0 hover:bg-[rgba(30,41,59,0.2)] transition-colors"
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
                </div>
                {data?.price_table?.additional_price_text && (
                  <p
                    className="text-[14px] text-[rgba(241,245,249,1)] font-normal leading-[22px] whitespace-pre"
                    style={{ tabSize: 8 }}
                  >
                    <span className="text-[#FF4D4F] mr-0.5">*</span>
                    {data.price_table.additional_price_text
                      .replace(/\\n/g, '\n')
                      .replace(/\\t/g, '\t')
                      .replace(/\\r/g, '\r')}
                  </p>
                )}
              </div>

              {/* 附加说明表格（markdown） */}
              {data?.price_table?.additional_table && (
                <div className="rounded-[12px] border border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,0.5)] overflow-hidden">
                  <div className="h-[56px] flex items-center px-[24px] border-b border-[rgba(30,41,59,1)]">
                    <span className="font-['PingFang_SC'] text-[18px] text-[rgba(241,245,249,1)] font-medium">
                      附加说明
                    </span>
                  </div>
                  <div className="px-[24px] py-[16px]">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        table({ children }) {
                          return (
                            <div className="w-full overflow-x-auto my-[8px]">
                              <table className="w-full border-collapse text-[14px]">
                                {children}
                              </table>
                            </div>
                          );
                        },
                        thead({ children }) {
                          return <thead className="bg-[rgba(30,41,59,0.4)]">{children}</thead>;
                        },
                        th({ children }) {
                          return (
                            <th className="border border-[rgba(30,41,59,1)] px-[12px] py-[8px] text-left text-[rgba(241,245,249,1)] font-medium">
                              {children}
                            </th>
                          );
                        },
                        td({ children }) {
                          return (
                            <td className="border border-[rgba(30,41,59,1)] px-[12px] py-[8px] text-[rgba(148,163,184,1)]">
                              {children}
                            </td>
                          );
                        },
                        p({ children }) {
                          return (
                            <p className="text-[14px] leading-[22px] text-[rgba(148,163,184,1)] mb-[8px]">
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
              )}

              {/* 权益 */}
              <div className="rounded-[12px] border border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,0.5)] overflow-hidden">
                {/* 标题行 - 底部对齐 */}
                <div className="h-[56px] flex items-end pb-[14px] px-[24px] border-b border-[rgba(30,41,59,1)]">
                  <span className="font-['PingFang_SC'] text-[18px] text-[rgba(241,245,249,1)] font-medium leading-none">
                    权益
                  </span>
                  <span className="font-['PingFang_SC'] text-[12px] text-[rgba(148,163,184,1)] font-normal ml-[4px] leading-none">
                    ({getUserLevelName(userMetadata?.level)}套餐)
                  </span>
                </div>

                <div className="py-[16px] px-[24px]">
                  <span className="font-['PingFang_SC'] text-[12px] text-[rgba(148,163,184,1)] font-normal mb-[8px] block">
                    API并发数
                  </span>
                  <div className="rounded-[8px] border border-[rgba(30,41,59,1)] overflow-hidden">
                    {benefitEntries.map(({ key, value }, idx) => (
                      <div
                        key={key}
                        className={`flex items-center ${idx > 0 ? 'border-t border-[rgba(30,41,59,1)]' : ''}`}
                      >
                        <div className="w-[80px] flex items-center h-[44px] px-[16px] bg-[rgba(30,41,59,0.4)]">
                          <span className="font-['PingFang_SC'] text-[14px] text-[rgba(241,245,249,1)] font-medium">
                            {key.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 flex items-center justify-center h-[44px] px-[16px]">
                          <span className="font-['PingFang_SC'] text-[14px] text-[rgba(241,245,249,1)] font-medium">
                            {formatBenefitValue(value)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
