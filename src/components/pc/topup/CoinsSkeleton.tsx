import { Skeleton } from '@/components/ui/skeleton';

export default function CoinsSkeleton() {
  return (
    <>
      {/* 币卡片网格 - 与 CoinsSection 的 4 列布局一致 */}
      <ul className="grid grid-cols-4 gap-3 w-full">
        {Array.from({ length: 8 }).map((_, i) => (
          <li key={i} className="box-border">
            <div className="w-full bg-violet-700/10 border border-solid border-[#6D28D980] rounded-lg">
              <div className="border-2 border-solid border-violet-700/10 rounded-md">
                <div className="flex justify-center items-center gap-2 mt-2">
                  <Skeleton className="w-6 h-6 rounded-full" />
                  <Skeleton className="h-6 w-10" />
                </div>
                <div className="h-[2px] w-[120px] mx-auto my-2 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                <div className="flex justify-center pb-1">
                  <Skeleton className="h-6 w-14" />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* 优惠券行 */}
      <div className="mt-8 w-full max-w-[1140px] mx-auto">
        <div className="flex items-center justify-end p-4 bg-violet-700/10 rounded-lg mb-4">
          <Skeleton className="h-5 w-20" />
        </div>

        {/* 协议勾选行 */}
        <div className="flex items-center justify-between text-sm mb-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded-sm" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-3 w-48" />
        </div>

        {/* 底部购买栏 */}
        <div
          className="flex justify-end py-4 px-6 rounded-[40px]"
          style={{ backgroundColor: '#100c39' }}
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
