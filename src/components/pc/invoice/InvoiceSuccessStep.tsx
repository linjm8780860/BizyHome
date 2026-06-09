'use client';

import React, { useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import InvoiceStepIndicator from '@/components/pc/invoice/InvoiceStepIndicator';
import InvoiceNoticePanel from '@/components/pc/invoice/InvoiceNoticePanel';
import { useInvoiceStore } from '@/store/invoiceStore';

export default function InvoiceSuccessStep() {
  const resetFlow = useInvoiceStore(s => s.resetFlow);
  const setStep = useInvoiceStore(s => s.setStep);

  const handleOpenTitleManage = useCallback(() => {
    useInvoiceStore.getState().setReturnStepAfterTitleEdit(3);
    setStep(4);
  }, [setStep]);

  return (
    <div className="w-full h-full flex justify-center items-stretch px-[24px] relative overflow-y-auto box-border">
      {/* 
        - [x] 优化 InvoiceSuccessStep.tsx 页面高度与间距
        - [x] 卡片 padding 与 min-h-[750px] 改为 min-h-[680px]
        - [x] 压缩页面主体 mt-[32px] 并微调成功定位偏移量
      */}
      {/* Background decoration */}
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

        <div className="w-full flex-1 rounded-[16px] box-border flex flex-col justify-start items-start">
          <InvoiceNoticePanel onManageTitle={handleOpenTitleManage} />

          <div className="w-full mt-[16px] flex-1 flex flex-col">
            <InvoiceStepIndicator currentStep={3} />

            {/* Success Content */}
            <div className="w-full flex-1 flex justify-center items-center">
              <div className="flex flex-col items-center mt-[-60px]">
                <div className="flex items-center mb-[18px]">
                  <CheckCircle2 className="w-[19px] h-[19px] text-[rgba(10,212,185,1)] mr-[13px]" />
                  <span className="font-['PingFang_SC'] text-[20px] text-[rgba(226,232,240,1)] font-semibold">
                    开票申请成功
                  </span>
                </div>

                <div className="text-center font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] max-w-[383px] mb-[18px]">
                  您的发票申请已提交成功，预计3个工作日内审核完毕发送到您的邮箱或手机，请耐心等待。
                </div>
                <button
                  onClick={resetFlow}
                  className="h-[42px] px-8 rounded-[7.7px] bg-[rgba(110,_41,_246,_1)] flex items-center justify-center cursor-pointer hover:bg-[#8349fa] transition-colors"
                >
                  <span className="font-['Alibaba_PuHuiTi'] text-[16px] text-white font-medium">
                    返回发票列表
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
