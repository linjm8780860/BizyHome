'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import bzb from '@/assets/images/bzb.png';
import { formatYuanNoFenFromCents } from '@/lib/utils';

interface CoinsSectionProps {
  products: any[];
  activeIndex: number;
  onSelect: (index: number) => void;
  selectedCoupon: any;
  onOpenCouponModal: () => void;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  getFinalPrice: () => number;
  onBuy: () => void;
  getCurrentProduct: () => any;
}

export default function CoinsSection({
  products,
  activeIndex,
  onSelect,
  selectedCoupon,
  onOpenCouponModal,
  checked,
  onCheckedChange,
  onBuy,
  getCurrentProduct,
}: CoinsSectionProps) {
  const router = useRouter();

  return (
    <>
      <ul className="grid grid-cols-4 gap-3 w-full">
        {products.map((item, index) => (
          <li key={index} className="box-border">
            <div
              className={`w-full bg-violet-700/10 cursor-pointer border border-solid border-[#6D28D980] rounded-lg hover:border-[#7C3AED] hover:shadow-[0_0_20px_0_#7C3AED] ${
                activeIndex === index ? 'border-[#7C3AED] shadow-[0_0_20px_0_#7C3AED]' : ''
              }`}
              onClick={() => onSelect(index)}
            >
              <div
                className={`border-2 transition-all duration-300 border-solid border-violet-700/10 rounded-md ${
                  activeIndex === index ? 'border-[#7C3AED]' : ''
                } hover:border-[#7C3AED]`}
              >
                <p className="flex justify-center justify-items-center items-center gap-2 text-[25px] mt-1">
                  <Image src={bzb} width={24} height={24} alt="coin" />
                  <span>
                    {item.value}
                    <span className="text-xs ml-1">币</span>
                  </span>
                </p>
                <div className="h-[2px] w-[120px] bg-gradient-to-r from-transparent via-white/50 to-transparent mx-auto"></div>
                <p className="text-[#d48806] text-[24px] text-center pb-1">
                  ¥ {formatYuanNoFenFromCents(item.price)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {products.length > 0 && (
        <div className="mt-8 w-full max-w-[1140px] mx-auto">
          <div
            className="flex items-center justify-end p-4 bg-violet-700/10 rounded-lg mb-4 cursor-pointer hover:bg-violet-700/20 transition-colors"
            onClick={() => {
              const p = getCurrentProduct();
              if (p?.available_coupons && p.available_coupons.length > 0) {
                onOpenCouponModal();
              }
            }}
          >
            <div className="flex items-center gap-2">
              <span className="text-white font-medium">优惠券</span>
              {selectedCoupon ? (
                <span className="text-[#d48806] font-medium">
                  减 ¥ {(selectedCoupon.discount / 100).toFixed(2)}
                </span>
              ) : (
                <>
                  <span className="text-gray-400 text-sm">
                    {getCurrentProduct()?.available_coupons &&
                    getCurrentProduct().available_coupons.length > 0
                      ? '选择优惠券'
                      : '暂无可用优惠券'}
                  </span>
                  {(!getCurrentProduct()?.available_coupons ||
                    getCurrentProduct().available_coupons.length === 0) && (
                    <button
                      className="ml-3 px-6 py-2 text-white text-sm font-medium rounded-[30px] hover:opacity-90 transition-opacity"
                      style={{
                        background: 'linear-gradient(90deg, #6E29F6 29.81%, #02F6F7 100%)',
                      }}
                      onClick={e => {
                        e.stopPropagation();
                        router.push('/claim-coupons');
                      }}
                    >
                      去领券
                    </button>
                  )}
                </>
              )}
            </div>
            <svg
              className="w-5 h-5 text-gray-400 ml-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>

          <div className="flex items-center justify-between text-sm mb-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="terms-coin"
                checked={checked}
                onCheckedChange={value => onCheckedChange(value as boolean)}
              />
              <Label htmlFor="terms-coin">确认支付即代表同意本平台</Label>
              <a
                href="https://docs.bizyair.cn/terms/terms.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-violet-400 cursor-pointer ml-1"
              >
                「充值服务协议 - BizyAir 文档」
              </a>
            </div>
            <span className="text-xs text-slate-400">
              注：该页面购买的是金币，有效期为1年（372天）
            </span>
          </div>

          <div
            className="flex justify-end py-4 px-6 rounded-[40px]"
            style={{ backgroundColor: '#100c39' }}
          >
            <div className="flex items-center gap-4">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-gray-400">实付款：</span>
                <span className="text-[#d48806] text-[32px] font-bold">
                  ¥{' '}
                  {formatYuanNoFenFromCents(
                    selectedCoupon
                      ? selectedCoupon.discounted_price
                      : getCurrentProduct()?.price || 0
                  )}
                </span>
                {selectedCoupon && (
                  <span className="text-sm text-gray-400 line-through">
                    ¥ {formatYuanNoFenFromCents(getCurrentProduct().price)}
                  </span>
                )}
              </div>
              <Button
                className="rounded-[20px] bg-violet-700 text-white px-8 hover:bg-violet-700/85 h-12"
                onClick={onBuy}
              >
                立即购买
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
