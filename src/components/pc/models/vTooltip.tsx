'use client';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface VTooltipProps {
  children: React.ReactNode;
  content: React.ReactNode;
  delayDuration?: number;
  disabled?: boolean;
  //tooltip显示在哪一边
  side?: 'top' | 'right' | 'bottom' | 'left';
  //对齐方式
  align?: 'start' | 'center' | 'end';
  //与触发元素的距离
  sideOffset?: number;
}

const VTooltip = ({
  children,
  content,
  delayDuration = 300,
  disabled = false,
  side = 'top',
  align = 'center',
  sideOffset = 4,
}: VTooltipProps) => {
  if (disabled) {
    return <>{children}</>;
  }
  return (
    <TooltipProvider>
      <Tooltip delayDuration={delayDuration}>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent
          className="bg-slate-800 text-white z-[9999]"
          side={side}
          align={align}
          sideOffset={sideOffset}
        >
          <div className="text-sm max-w-[80vw]">{content}</div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default VTooltip;
