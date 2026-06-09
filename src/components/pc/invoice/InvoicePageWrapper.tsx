'use client';

import React from 'react';

interface InvoicePageWrapperProps {
  title: string;
  children: React.ReactNode;
}

export default function InvoicePageWrapper({ title, children }: InvoicePageWrapperProps) {
  return (
    <div className="w-full h-full flex justify-center items-stretch p-[33px_24px] relative overflow-y-auto box-border">
      {/* Background decoration */}
      <img
        src="/images/invoice/dashboard-bg.png"
        alt=""
        className="fixed top-0 left-[200px] h-screen pointer-events-none opacity-50 z-0"
      />

      <div className="w-full min-h-[750px] rounded-[8px] box-border shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] bg-[rgba(2,_6,_23,_1)] flex flex-col justify-start items-start p-[24px_24px_48px_24px] relative z-10">
        {/* Title */}
        <div className="w-full h-[49px] box-border flex flex-row flex-nowrap justify-start items-center pt-[16px] mb-[10px]">
          <div className="font-['PingFang_SC'] text-[20px] whitespace-nowrap text-[rgba(226,232,240,1)] leading-[24px] font-semibold flex items-center">
            {title}
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
