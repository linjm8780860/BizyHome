import React from 'react';
import { ChevronRight, Check } from 'lucide-react';

interface InvoiceStepIndicatorProps {
  currentStep: number;
}

export default function InvoiceStepIndicator({ currentStep }: InvoiceStepIndicatorProps) {
  const steps = [
    { num: 1, label: '选择账单' },
    { num: 2, label: '确认发票信息' },
    { num: 3, label: '提交申请' },
  ];

  return (
    <div className="w-full flex pb-[32px]">
      <div className="flex flex-row flex-nowrap justify-start items-center gap-[11px]">
        {steps.map((step, index) => {
          const isActive = step.num === currentStep;
          const isPast = step.num < currentStep;

          let circleClasses =
            'w-[19px] h-[19px] rounded-full flex flex-col justify-center items-center box-border ';
          let textClasses =
            "font-['PingFang_SC'] text-[14px] whitespace-nowrap leading-[160%] font-semibold ";
          let numClasses =
            "font-['PingFang_SC'] text-[12px] whitespace-nowrap text-center leading-[160%] font-semibold ";

          if (isActive) {
            circleClasses += 'border border-[#6E29F6] bg-[#6E29F6]';
            textClasses += 'text-slate-100';
            numClasses += 'text-white';
          } else if (isPast) {
            circleClasses += 'border border-transparent bg-[#6E29F6]/50';
            textClasses += 'text-slate-400';
            numClasses += 'text-white/80';
          } else {
            circleClasses += 'border border-transparent bg-[#6E29F6]/50';
            textClasses += 'text-slate-400';
            numClasses += 'text-white/80';
          }

          return (
            <React.Fragment key={step.num}>
              <div className="flex flex-row flex-nowrap justify-start items-center">
                <div className={circleClasses}>
                  {isPast ? (
                    <Check className="w-[12px] h-[12px] text-white/80" strokeWidth={3} />
                  ) : (
                    <span className={numClasses}>{step.num}</span>
                  )}
                </div>
                <div className={`ml-[8px] flex-shrink-0 ${textClasses}`}>{step.label}</div>
              </div>
              {index < steps.length - 1 && (
                <ChevronRight
                  className={`w-3 h-3 ${step.num < currentStep ? 'text-[#6E29F6]' : 'text-slate-400'}`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
