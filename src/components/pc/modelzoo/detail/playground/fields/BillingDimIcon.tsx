import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function BillingDimIcon() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <img
            className="w-[14px] h-[14px] text-slate-400 ml-2 cursor-help"
            src="https://storage.bizyair.cn/img/20250310/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp"
            alt="Coin Icon"
          />
        </TooltipTrigger>
        <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
          调整参数会影响价格
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
