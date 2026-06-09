'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface InvoiceNoticePanelProps {
  onManageTitle?: () => void;
}

export default function InvoiceNoticePanel({ onManageTitle }: InvoiceNoticePanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="w-full box-border flex flex-col flex-nowrap justify-start items-start">
      <div className="w-full rounded-[8px] box-border bg-[rgba(15,_23,_42,_1)] flex flex-col justify-start items-start p-[12px_16px]">
        <div className="flex justify-start items-start">
          <div className="ml-3 font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] leading-[160%] font-normal">
            <div>
              1. 充值金币目前仅支持按{' '}
              <span className="text-[rgba(255,187,92,1)]">实际消耗金额</span>{' '}
              开具，充值未消费的金币无法申请发票。
            </div>
            <div>
              2. 提交申请后预计在 <span className="text-[rgba(255,187,92,1)]">3个工作日</span>{' '}
              内发送至您的邮箱或手机，如未收到可提交
              <span
                onClick={() =>
                  window.open(
                    'https://siliconflow.feishu.cn/share/base/form/shrcnhYZZpLLsLZpLiTqdvzqcCh',
                    '_blank'
                  )
                }
                className="font-medium text-[#6E29F6] cursor-pointer hover:underline"
              >
                「意见反馈」
              </span>
              咨询。
            </div>
            {isExpanded && (
              <>
                <div>
                  3. 提交开票申请前，请先在{' '}
                  <span
                    onClick={onManageTitle}
                    className="font-medium text-[#6E29F6] cursor-pointer hover:underline"
                  >
                    「管理发票信息」
                  </span>{' '}
                  中确认发票抬头等信息；如需企业抬头但暂无法认证，可选择开具企业普通发票。
                </div>
                <div>4. 因系统原因，2025 年9月前的消耗金额和订单无法开具发票。</div>
                <div>
                  5. 支持根据 T-1 日及之前的订单、T-1 日及之前账单开具发票。发票开具成功后，
                  <span className="text-[rgba(255,187,92,1)]">相关订单将无法退款</span>
                  ，请您理解。
                </div>
              </>
            )}
          </div>
        </div>
        <div
          className="w-fit h-[22px] flex flex-row items-center cursor-pointer ml-[32px] mt-[4px]"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[#6E29F6] leading-[160%] font-medium">
            {isExpanded ? '收起更多' : '展开更多'}
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-[#6E29F6] ml-1" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6E29F6] ml-1" />
          )}
        </div>
      </div>
    </div>
  );
}
