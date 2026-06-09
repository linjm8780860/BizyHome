'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface Step {
  title: string;
}

interface AuthStepperProps {
  steps: Step[];
  currentStep: number; // 1-indexed
  className?: string;
}

export default function AuthStepper({ steps, currentStep, className }: AuthStepperProps) {
  return (
    <div
      className={cn(
        'w-full flex items-center justify-between pointer-events-none select-none',
        className
      )}
    >
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;

        return (
          <React.Fragment key={index}>
            {/* Step Item */}
            <div className="flex flex-row items-center gap-2 relative z-10 transition-all duration-300 shrink-0">
              <div
                className={cn(
                  'w-8 h-8 shrink-0 rounded-full border flex items-center justify-center text-sm font-medium transition-all duration-500',
                  isActive
                    ? 'border-[#6E29F6] bg-[#6E29F6] text-white shadow-lg shadow-[#6E29F6]/20 scale-110'
                    : 'border-transparent bg-[#6E29F6]/50 text-white/80'
                )}
              >
                {isCompleted ? <Check size={18} strokeWidth={2} /> : stepNumber}
              </div>
              <span
                className={cn(
                  'text-[13px] whitespace-nowrap transition-colors duration-300',
                  isActive ? 'text-slate-100 font-medium' : 'text-slate-400'
                )}
              >
                {step.title}
              </span>
            </div>

            {/* Connecting Line */}
            {index < steps.length - 1 && (
              <div className="flex-1 h-[1px] bg-slate-800 mx-4 relative overflow-hidden self-center min-w-[12px]">
                <div
                  className={cn(
                    'absolute inset-0 bg-[#6E29F6] transition-all duration-700 ease-in-out',
                    isCompleted ? 'translate-x-0' : '-translate-x-full'
                  )}
                  style={{ width: '100%' }}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
