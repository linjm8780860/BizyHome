'use client';

import React from 'react';

export default function InvoiceDashboardNoticePanel() {
  const handleGoToAuth = () => {
    window.location.href = '/account/authentication';
  };

  const handleGoToFeedback = () => {
    window.open(
      'https://siliconflow.feishu.cn/share/base/form/shrcnhYZZpLLsLZpLiTqdvzqcCh',
      '_blank'
    );
  };

  return (
    <div className="w-full box-border flex flex-col flex-nowrap justify-start items-start mb-[16px]">
      <div className="w-full rounded-[8px] box-border bg-[rgba(15,_23,_42,_1)] flex flex-col justify-start items-start p-[12px_16px]">
        <div className="flex justify-start items-start">
          <div className="ml-3 font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] leading-[160%] font-normal">
            <div>
              1. 仅 <span className="text-[rgba(255,187,92,1)]">已消费金额</span>{' '}
              可以申请开具发票，充值未消费的充值余额{' '}
              <span className="text-[rgba(255,187,92,1)]">不可开具发票</span>
              ，您可酌情申请退款；已开票金额不可重复开票；
            </div>
            <div>
              2. 当日20:00以后的发票申请将在下个工作日10:00后处理，发票将在{' '}
              <span className="text-[rgba(255,187,92,1)]">3个工作日</span> 内开具完成；
            </div>
            <div>
              3.
              根据我国税收相关政策要求，发票抬头需与实名认证主体名称一致，个人账号无法开具机构抬头发票；如有需要，您可以{' '}
              <span
                onClick={handleGoToAuth}
                className="font-medium text-[#6E29F6] cursor-pointer hover:underline"
              >
                变更认证主体
              </span>
              ；若完成认证确有困难，且可以配合提供相应证明材料，请{' '}
              <span
                onClick={handleGoToFeedback}
                className="font-medium text-[#6E29F6] cursor-pointer hover:underline"
              >
                点击这里
              </span>{' '}
              登记。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
