import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

interface CouponSelectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCoupon: any;
  availableCoupons: any[];
  onCouponSelect: (coupon: any) => void;
}

export default function CouponSelectModal({
  open,
  onOpenChange,
  selectedCoupon,
  availableCoupons,
  onCouponSelect,
}: CouponSelectModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-[#020617] border-slate-700">
        <DialogTitle className="text-xl font-bold text-white mb-4">选择优惠券</DialogTitle>
        <div className="space-y-3 max-h-[400px] overflow-y-auto scrollbar-hidden">
          {/* 不使用优惠券选项 */}
          <div
            className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
              !selectedCoupon
                ? 'border-violet-500 bg-violet-500/10'
                : 'border-slate-700 hover:border-slate-600'
            }`}
            onClick={() => onCouponSelect(null)}
          >
            <div className="text-white font-medium">不使用优惠券</div>
          </div>

          {/* 可用优惠券列表 */}
          {availableCoupons?.map((coupon: any) => (
            <div
              key={coupon.id}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                selectedCoupon?.id === coupon.id
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-slate-700 hover:border-slate-600'
              }`}
              onClick={() => onCouponSelect(coupon)}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="text-white font-medium mb-1">{coupon.template.name}</div>
                  <div className="text-xs text-gray-500 mt-1">有效期至: {coupon.expire_time}</div>
                </div>
                <div className="text-[#d48806] text-2xl font-bold">
                  -¥ {(coupon.discount / 100).toFixed(2)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
