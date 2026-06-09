'use client';

import React, { useState, useEffect } from 'react';
import { callLogService } from '@/services/callLogService';
import { CallLogDetail, CallType, hasCallLogResultOutputs } from '@/types/callLog';
import { showSuccessToast } from '@/utils/toast';
import { Loader2 } from 'lucide-react';
import { CodeTab } from './DetailShared';
import { CallLogBasicInfoSection } from './DetailBasicInfo';
import { CallLogResultsSection } from './DetailResults';
import { RequestInfoTab } from './DetailRequest';

interface Props {
  requestId: string;
  callType: CallType;
}

export default function CallLogDetailComponent({ requestId, callType }: Props) {
  const [detail, setDetail] = useState<CallLogDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDetail() {
      setLoading(true);
      try {
        const res = await callLogService.getCallDetail(callType, requestId);
        setDetail(res.data);
      } catch (error) {
        console.error('Failed to fetch detail:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [requestId, callType]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    showSuccessToast('已复制到剪贴板');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#020617]">
        <Loader2 className="w-8 h-8 animate-spin text-[#6D28D9]" />
      </div>
    );
  }

  if (!detail) return null;

  return (
    <div className="w-full bg-[#020617] flex flex-col items-center pt-[24px] px-[48px] pb-[48px]">
      <div className="w-full max-w-[1440px] flex flex-col items-center">
        <div className="w-full max-w-[1416px] mb-[12px] flex items-center px-2">
          <h1 className="font-['Inter'] text-[24px] font-semibold text-[#F1F5F9] leading-[32px] tracking-[-0.02em]">
            调用记录详情
          </h1>
        </div>

        <div className="w-full max-w-[1440px] rounded-[16px] border border-[#1F2937] bg-[#020617] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] p-[24px] flex flex-col gap-[32px]">
          <div className="w-full rounded-[8px] bg-[#0F172A] p-[16px]">
            <CallLogBasicInfoSection detail={detail} callType={callType} />
          </div>

          {hasCallLogResultOutputs(detail) && (
            <div className="w-full rounded-[8px] bg-[#0F172A] p-[16px]">
              <CallLogResultsSection detail={detail} />
            </div>
          )}

          <div className="w-full rounded-[8px] bg-[#0F172A] p-[16px]">
            <RequestInfoTab detail={detail} callType={callType} onCopy={handleCopy} />
          </div>

          <div className="w-full rounded-[8px] bg-[#0F172A] p-[16px]">
            <CodeTab title="响应信息" content={detail.poll_result} onCopy={handleCopy} />
          </div>
        </div>
      </div>
    </div>
  );
}
