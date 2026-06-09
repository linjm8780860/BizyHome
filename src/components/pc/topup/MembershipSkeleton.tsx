import { Skeleton } from '@/components/ui/skeleton';

export default function MembershipSkeleton() {
  return (
    <>
      {/* 分类 Tab */}
      <div className="w-full flex justify-center mb-8">
        <div className="flex items-center gap-2 p-1.5 bg-[#1E293B] rounded-[26px]">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="px-6 py-2.5 rounded-[22px] h-9 w-24" />
          ))}
        </div>
      </div>

      {/* 卡片区域：1个免费版 + 2个会员卡片 */}
      <div className="flex justify-center gap-6 w-full pb-4">
        {/* 免费版卡片 */}
        <div className="w-[340px] flex-shrink-0">
          <div className="bg-slate-800/50 border border-slate-600 p-6 rounded-[20px] h-[330px]">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-7 w-16" />
            </div>
            <Skeleton className="h-4 w-48 mb-4" />
            <Skeleton className="h-9 w-16 mb-4" />
            <div className="w-full h-px my-6 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <div className="flex items-start gap-2 mb-2">
              <Skeleton className="w-5 h-5 rounded-full mt-0.5" />
              <Skeleton className="h-5 w-44" />
            </div>
            <div className="flex items-start gap-2 mt-3">
              <Skeleton className="w-5 h-5 rounded-full mt-0.5" />
              <Skeleton className="h-4 w-56" />
            </div>
          </div>
        </div>

        {/* 会员卡片 1 */}
        <div className="w-[340px] flex-shrink-0">
          <div className="border-[3px] border-violet-400/30 p-6 rounded-[20px] h-[330px]">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-7 w-20" />
            </div>
            <Skeleton className="h-4 w-40 mb-4" />
            <div className="flex items-baseline gap-2 mb-2">
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="w-full h-px my-6 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <div className="flex items-start gap-2 mb-2">
              <Skeleton className="w-5 h-5 rounded-full mt-0.5" />
              <Skeleton className="h-5 w-48" />
            </div>
            <div className="flex items-start gap-2 mt-3">
              <Skeleton className="w-5 h-5 rounded-full mt-0.5" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </div>

        {/* 会员卡片 2 */}
        <div className="w-[340px] flex-shrink-0">
          <div className="border-[3px] border-violet-400/30 p-6 rounded-[20px] h-[330px]">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-7 w-20" />
            </div>
            <Skeleton className="h-4 w-40 mb-4" />
            <div className="flex items-baseline gap-2 mb-2">
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="w-full h-px my-6 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <div className="flex items-start gap-2 mb-2">
              <Skeleton className="w-5 h-5 rounded-full mt-0.5" />
              <Skeleton className="h-5 w-48" />
            </div>
            <div className="flex items-start gap-2 mt-3">
              <Skeleton className="w-5 h-5 rounded-full mt-0.5" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </div>
      </div>

      {/* 优惠券行 */}
      <div className="mt-8 w-full max-w-[1140px] mx-auto">
        <div className="flex items-center justify-end p-4 bg-violet-700/10 rounded-lg mb-4">
          <Skeleton className="h-5 w-20" />
        </div>

        {/* 底部购买栏 */}
        <div
          className="flex justify-end py-4 px-6 rounded-[10px]"
          style={{ backgroundColor: '#16082c' }}
        >
          <div className="flex items-center gap-4">
            <div className="flex items-baseline gap-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-8 w-20" />
            </div>
            <Skeleton className="h-12 w-24 rounded-[20px]" />
          </div>
        </div>
      </div>
    </>
  );
}
