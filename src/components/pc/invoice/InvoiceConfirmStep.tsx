'use client';

import React, { useState, useEffect, useCallback } from 'react';
import InvoiceStepIndicator from '@/components/pc/invoice/InvoiceStepIndicator';
import InvoiceNoticePanel from '@/components/pc/invoice/InvoiceNoticePanel';
import ConfirmSubmitModal from '@/components/pc/invoice/ConfirmSubmitModal';
import { fetchFapiaoTitle, commitFapiaoRequisition } from '@/services/invoiceService';
import { useInvoiceStore } from '@/store/invoiceStore';
import type { FapiaoTitle, CommitInvoicePayload } from '@/types/invoice';
import {
  getGenreDisplay,
  fenToYuan,
  isEnterpriseGenre,
  hasRealNameCompletedForInvoice,
  incrementMonth,
} from '@/constants/invoice';
import { showErrorToast } from '@/utils/toast';
import { useUserStore } from '@/store/userStore';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function InvoiceConfirmStep() {
  const {
    invoiceType,
    selectedOrders,
    startMonth,
    endMonth,
    cachedTitle,
    setCachedTitle,
    setStep,
    getCommitAmount,
  } = useInvoiceStore();

  const [title, setTitle] = useState<FapiaoTitle | null>(cachedTitle);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const metadata = useUserStore(s => s.metadata);
  const hasRealName = hasRealNameCompletedForInvoice(metadata);

  const commitAmount = getCommitAmount();

  // 加载抬头
  useEffect(() => {
    const load = async () => {
      try {
        const t = await fetchFapiaoTitle();
        setTitle(t);
        setCachedTitle(t);
      } catch {
        // 无抬头数据
      }
    };
    load();
  }, [setCachedTitle]);

  const handleEditTitle = useCallback(() => {
    useInvoiceStore.getState().setReturnStepAfterTitleEdit(2);
    setStep(4);
  }, [setStep]);

  const handleSubmit = useCallback(async () => {
    if (!title) {
      showErrorToast('请先填写发票抬头信息');
      return;
    }
    if (commitAmount <= 0) {
      showErrorToast('开票金额不能为0');
      return;
    }
    setSubmitLoading(true);
    try {
      const payload: CommitInvoicePayload = {
        type: invoiceType,
        amount: commitAmount,
        fapiao_genre: title.fapiao_genre,
        name: title.name,
        receive_type: title.receive_type,
        receive_to: title.receive_to,
        tax_no: title.tax_no,
        bank_name: title.bank_name,
        bank_number: title.bank_number,
        address: title.address,
        phone_number: title.phone_number,
      };
      if (invoiceType === 'by_order') {
        payload.order_ids = Array.from(selectedOrders.keys());
      } else {
        payload.start_month = startMonth;
        payload.end_month = incrementMonth(endMonth);
      }
      await commitFapiaoRequisition(payload);
      setIsSubmitModalOpen(false);
      setStep(3);
    } catch {
      showErrorToast('提交失败，请重试');
    } finally {
      setSubmitLoading(false);
    }
  }, [title, commitAmount, invoiceType, selectedOrders, startMonth, endMonth, setStep]);

  return (
    <div className="w-full h-full flex justify-center items-stretch px-[24px] relative overflow-y-auto box-border">
      {/* Background decoration reused */}
      <img
        src="/images/invoice/dashboard-bg.png"
        alt=""
        className="fixed top-0 left-[200px] h-screen pointer-events-none opacity-50 z-0"
      />

      <div className="w-full min-h-[680px] rounded-[8px] box-border shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] bg-[rgba(2,_6,_23,_1)] flex flex-col justify-start items-start p-[20px_20px_20px_20px] relative z-10">
        {/* Title */}
        <div className="w-full h-[49px] box-border flex flex-row flex-nowrap justify-start items-center pt-[16px] mb-[10px]">
          <div className="font-['PingFang_SC'] text-[20px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[24px] font-semibold flex items-center">
            开具发票
          </div>
        </div>

        <div className="w-full flex-1 rounded-[16px] box-border flex flex-col justify-start items-start relative pb-2">
          <InvoiceNoticePanel onManageTitle={handleEditTitle} />

          <div className="w-full mt-[16px] ml-[0.5px]">
            <InvoiceStepIndicator currentStep={2} />

            {/* Header: 修改 */}
            <div className="w-full h-[33px] flex flex-row justify-between items-center mt-[16px]">
              <div className="font-['PingFang_SC'] text-[20px] text-[rgba(226,232,240,1)] font-semibold flex items-center">
                开具发票
              </div>
              <div
                onClick={handleEditTitle}
                className="flex items-center cursor-pointer text-[rgba(148,163,184,1)] hover:text-white transition-colors"
              >
                <span className="font-['PingFang_SC'] text-[14px] leading-[160%]">修改</span>
              </div>
            </div>

            {/* Step 2 Info Card */}
            <div className="w-full overflow-hidden rounded-[8px] bg-[rgba(15,23,42,1)] mt-[12px] p-[10px_16px]">
              <div className="flex flex-col gap-[14px] px-[19px] py-[6px]">
                {/* 发票抬头 */}
                <div className="flex flex-col gap-[8px]">
                  <div className="font-['PingFang_SC'] text-[16px] text-[rgba(203,213,225,1)] font-medium">
                    发票抬头
                  </div>
                  {title ? (
                    <div className="flex flex-col gap-[8px]">
                      <div className="flex items-center">
                        <span className="w-[107px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                          发票类型
                        </span>
                        <span className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                          {getGenreDisplay(title.fapiao_genre)}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <span className="w-[107px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                          发票抬头
                        </span>
                        <span className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                          {title.name}
                        </span>
                      </div>
                      {isEnterpriseGenre(title.fapiao_genre) && (
                        <div className="flex items-center">
                          <span className="w-[107px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                            纳税人识别号
                          </span>
                          <span className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                            {title.tax_no || '-'}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="font-['PingFang_SC'] text-[14px] text-[rgba(255,187,92,1)]">
                      尚未设置发票抬头，请点击右上角&quot;修改&quot;设置
                    </div>
                  )}
                </div>

                {/* 接收方式 */}
                {title && (
                  <div className="flex flex-col gap-[8px]">
                    <div className="font-['PingFang_SC'] text-[16px] text-[rgba(203,213,225,1)] font-medium">
                      接收方式
                    </div>
                    <div className="flex items-center">
                      <span className="w-[107px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)]">
                        {title.receive_type === 'MOBILE' ? '接收手机号' : '接收邮箱'}
                      </span>
                      <span className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)]">
                        {title.receive_to || '-'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Amount Section */}
            <div className="mt-[16px] flex flex-col gap-[12px]">
              <div className="font-['PingFang_SC'] text-[20px] text-[rgba(226,232,240,1)] font-semibold">
                开具发票
              </div>
              <div className="font-['PingFang_SC'] text-[24px] text-[rgba(255,187,92,1)] font-medium">
                ¥{fenToYuan(commitAmount)}
              </div>
            </div>

            {/* Submit Action */}
            <div className="w-full flex justify-end mt-[16px]">
              <div className="flex items-center">
                <button
                  onClick={() => setStep(1)}
                  className="h-[28.6px] px-6 mr-[8px] rounded-[6.6px] border border-slate-700 bg-transparent text-[rgba(203,213,225,1)] font-['PingFang_SC'] text-[14px] font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  上一步
                </button>
                <TooltipProvider delayDuration={200}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex">
                        <button
                          onClick={() => setIsSubmitModalOpen(true)}
                          disabled={!title || !hasRealName}
                          className="h-[28.6px] px-6 rounded-[7.7px] bg-[#6E29F6] text-white font-['Alibaba_PuHuiTi'] text-[14px] font-medium hover:bg-[#8349fa] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          提交
                        </button>
                      </span>
                    </TooltipTrigger>
                    {(!title || !hasRealName) && (
                      <TooltipContent
                        side="top"
                        className="p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50 max-w-[280px]"
                      >
                        <span className="text-[12px] text-[rgba(203,213,225,1)]">
                          {!hasRealName ? (
                            <>
                              您还未完成实名认证，认证后可提交开票申请
                              <span
                                role="link"
                                tabIndex={0}
                                onClick={() => {
                                  window.location.href = '/account/authentication';
                                }}
                                className="text-[#6E29F6] cursor-pointer hover:underline ml-1"
                              >
                                立即认证
                              </span>
                            </>
                          ) : (
                            '尚未设置发票抬头'
                          )}
                        </span>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmSubmitModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onConfirm={handleSubmit}
        title={title}
        amount={commitAmount}
        loading={submitLoading}
      />
    </div>
  );
}
