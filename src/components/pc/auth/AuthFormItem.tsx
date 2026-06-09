import React from 'react';
import { FormControl, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { cn } from '@/lib/utils';

interface AuthFormItemProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
  message?: string;
}

export default function AuthFormItem({
  label,
  required,
  children,
  className,
  message,
}: AuthFormItemProps) {
  return (
    <FormItem
      className={cn(
        'space-y-1.5 p-4 rounded-lg bg-[#0F172A] border border-slate-800 transition-all focus-within:border-slate-700',
        className
      )}
    >
      <FormLabel className="text-sm font-medium text-slate-100 px-1">
        {label}
        {required && <span className="text-[#FA541C] ml-1">*</span>}
      </FormLabel>
      <FormControl>{children}</FormControl>
      {message && <FormMessage className="text-[10px] text-[#FA541C] pl-1" />}
    </FormItem>
  );
}
