'use client';

import React, { useState, useEffect } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';
import Image from 'next/image';
import notFoundImg from '@/assets/images/records/not_found.png';
import Link from 'next/link';
import glowRight from '@/assets/images/coupon/glow_right.png';
import glowLeft from '@/assets/images/coupon/glow_left.png';
import pageBg from '@/assets/images/coupon/page_bg.png';
import couponAvailableBg from '@/assets/images/coupon/coupon_available_bg.png';
import couponDisabledBg from '@/assets/images/coupon/coupon_disabled_bg.png';

interface CouponTemplate {
  id: number;
  name: string;
  description: string;
  value: number;
  type: 'FIXED' | 'PERCENTAGE';
  min_amount?: number;
  max_discount_amount?: number;
  applicable_scope: string;
  scope_values: string[];
  validity_type: string;
  validity_start_time: string;
  validity_end_time: string;
  validity_period?: number;
  status: number;
  claimed?: boolean;
}

interface UserCoupon {
  id: string;
  coupon_template_id: string;
  template: CouponTemplate;
  status: 'unused' | 'used' | 'expired';
  claimed_at: string;
  used_at?: string;
}

export default function ClaimCoupons() {
  const [userCoupons, setUserCoupons] = useState<UserCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingIds, setClaimingIds] = useState<Set<number>>(new Set());

  const {
    items: availableCoupons,
    loading: listLoading,
    loadingMore,
    setItems,
  } = useInfiniteScroll<CouponTemplate>({
    pageSize: 10,
    loadPage: async (page, pageSize) => {
      const params = new URLSearchParams({
        current: page.toString(),
        page_size: pageSize.toString(),
      });
      const response = await clientFetch(`/y/v1/coupon/templates/available?${params}`);
      if (response.code === 20000) {
        return {
          items: response.data?.list || [],
          total: response.data?.total || 0,
        };
      }
      return { items: [], total: 0 };
    },
    getItemId: c => c.id,
  });

  // 获取用户已领取的优惠券（用于检查是否已领取）
  const fetchUserCoupons = async () => {
    try {
      const params = new URLSearchParams({
        current: '1',
        page_size: '100',
        status: '1',
      });
      const response = await clientFetch(`/y/v1/coupon/users?${params}`);
      if (response.code === 20000) {
        setUserCoupons(response.data?.list || []);
      }
    } catch (error) {
      console.error('获取用户优惠券失败:', error);
    }
  };

  // 领取优惠券
  const claimCoupon = async (couponTemplateId: number) => {
    if (claimingIds.has(couponTemplateId)) return;

    setClaimingIds(prev => new Set(prev).add(couponTemplateId));

    try {
      const response = await clientFetch('/y/v1/coupon/claim', {
        method: 'POST',
        body: { coupon_template_id: couponTemplateId },
      });

      if (response.code === 20000) {
        //乐观更新单条状态
        setItems(prev => prev.map(c => (c.id === couponTemplateId ? { ...c, claimed: true } : c)));
      }
    } catch (error) {
      console.error('领取优惠券失败:', error);
    } finally {
      setClaimingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(couponTemplateId);
        return newSet;
      });
    }
  };

  // 格式化金额（分转元）
  const formatAmount = (amountInCents: number) => {
    return (amountInCents / 100).toFixed(2);
  };

  // 检查优惠券是否已被领取
  const isCouponClaimed = (templateId: number) => {
    return userCoupons.some(coupon => coupon.coupon_template_id === templateId.toString());
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchUserCoupons();
      setLoading(false);
    };
    loadData();
  }, []);

  return (
    <>
      <div className="relative bg-[#020617] w-full h-full min-h-[800px] overflow-y-auto overflow-x-hidden scrollbar-custom flex flex-col items-center">
        {/* Background images */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[829px] h-[445px] max-w-full overflow-hidden">
            <Image
              src={glowRight}
              alt=""
              fill
              className="object-contain object-right-top"
              priority
              unoptimized
            />
          </div>
          <div className="absolute top-0 left-[62px] w-[472px] h-[225px] max-w-full overflow-hidden">
            <Image
              src={glowLeft}
              alt=""
              fill
              className="object-contain object-left-top"
              priority
              unoptimized
            />
          </div>
          <div className="absolute top-0 left-0 w-full h-[533px] min-w-[1000px]">
            <Image
              src={pageBg}
              alt=""
              fill
              className="object-cover object-top"
              priority
              unoptimized
            />
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 w-full max-w-[1272px] flex flex-col items-center pb-[80px] px-[36px]">
          {/* Tab Toggle */}
          <div className="mt-[48px] w-full flex justify-center">
            <div className="h-[50px] rounded-full border border-white/10 bg-white/5 backdrop-blur-xl flex items-center p-1.5 px-[6px]">
              <Link
                href="/pc/claim-coupons"
                className="w-[105px] h-[36px] rounded-full flex justify-center items-center transition-all bg-[#6E29F6] shadow-[0_0_12px_rgba(110,41,246,0.5)] text-[#F1F5F9]"
              >
                <span className="font-alibaba text-[14px] font-bold tracking-[0.6px]">
                  领券中心
                </span>
              </Link>
              <Link
                href="/pc/coupon-center"
                className="w-[120px] h-[36px] rounded-full flex justify-center items-center transition-all ml-1 text-[#F1F5F9] hover:text-white"
              >
                <span className="font-alibaba text-[14px] font-bold tracking-[0.6px]">
                  我的优惠券
                </span>
              </Link>
            </div>
          </div>

          {/* Page Title */}
          <div className="mt-[32px] flex flex-col items-center">
            <h2 className="font-alibaba text-[24px] text-[#F1F5F9] leading-none font-bold">
              领券专场
            </h2>
            <p className="font-alibaba text-[16px] text-[#E6D9FF] opacity-80 tracking-[0.45px] mt-[16px] leading-none">
              精选优惠券，立即享优惠
            </p>
          </div>

          {/* 券列表区域 */}
          <div className="w-full mt-[44px]">
            {loading || listLoading ? (
              <div className="flex justify-center items-center h-60">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#02F6F7] mr-2"></div>
                <span className="text-gray-300">加载中...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {availableCoupons.length === 0 ? (
                  <div className="w-full flex flex-col items-center justify-center py-[80px]">
                    <Image
                      src={notFoundImg}
                      className="w-[140px] h-[96px]"
                      alt="no data"
                      unoptimized
                    />
                    <div className="mt-[18px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)] font-semibold">
                      暂无可领取的优惠券
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex justify-start">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-x-[16px] gap-y-[20px] w-full">
                      {availableCoupons.map(coupon => {
                        const claimed = isCouponClaimed(coupon.id);
                        const claiming = claimingIds.has(coupon.id);
                        const isDisabled = claimed || coupon.claimed || coupon.status !== 2;
                        const bgImage = isDisabled ? couponDisabledBg : couponAvailableBg;
                        const titleColor = isDisabled ? 'text-[#94A3B8]' : 'text-white';
                        const subtitleColor = isDisabled ? 'text-[#94A3B8]' : 'text-[#02F6F7]';

                        return (
                          <div
                            key={coupon.id}
                            className="relative w-full max-w-[389px] h-[96px] flex items-center shrink-0"
                            style={{
                              backgroundImage: `url(${bgImage.src})`,
                              backgroundSize: '100% 100%',
                            }}
                          >
                            <div className="w-[143px] flex flex-col items-center justify-center pt-[2px]">
                              <div className="flex items-baseline gap-[2px]">
                                {coupon.type === 'FIXED' && (
                                  <span
                                    className={`text-[16px] font-pingfang font-normal leading-none ${titleColor}`}
                                  >
                                    ¥
                                  </span>
                                )}
                                <span
                                  className={`text-[28px] font-bold font-sf-pro leading-none ${titleColor}`}
                                >
                                  {coupon.type === 'FIXED'
                                    ? parseFloat(formatAmount(coupon.value)).toString()
                                    : Math.round(coupon.value * 10)}
                                </span>
                                {coupon.type === 'PERCENTAGE' && (
                                  <span
                                    className={`text-[16px] font-pingfang font-normal leading-none ${titleColor} ml-[2px]`}
                                  >
                                    折
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[12px] mt-[6px] font-pingfang font-normal leading-none text-center ${titleColor}`}
                              >
                                {coupon.validity_type === 'DAYS_AFTER_RECEIVE'
                                  ? `领取后${coupon.validity_period || 7}天有效`
                                  : `领取后7天有效`}
                              </div>
                            </div>

                            <div className="flex-1 flex flex-col items-start justify-center ml-[2px]">
                              <div
                                className={`text-[14px] font-semibold leading-none mb-[8px] truncate max-w-[120px] ${titleColor}`}
                                title={coupon.name}
                              >
                                {coupon.name}
                              </div>
                              <div
                                className={`text-[14px] font-normal leading-none truncate max-w-[120px] ${subtitleColor}`}
                              >
                                {coupon.min_amount && coupon.min_amount > 0
                                  ? `满¥${formatAmount(coupon.min_amount)}可用`
                                  : '无门槛'}
                              </div>
                            </div>

                            <div className="w-[115px] flex items-center justify-end pr-[29px]">
                              <button
                                onClick={() => claimCoupon(coupon.id)}
                                disabled={isDisabled || claiming}
                                className={`w-[81px] h-[30px] rounded-full flex items-center justify-center text-[12px] tracking-[0.22px] font-pingfang transition-all ${
                                  isDisabled
                                    ? 'bg-[#1E293B] text-[#94A3B8]'
                                    : claiming
                                      ? 'bg-[#6E29F6]/50 text-white cursor-not-allowed'
                                      : 'bg-[#6E29F6] text-white hover:bg-[#5A20C7]'
                                }`}
                              >
                                {claimed || coupon.claimed
                                  ? '已领取'
                                  : claiming
                                    ? '领取中...'
                                    : coupon.status !== 2
                                      ? '不可用'
                                      : '立即领取'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {loadingMore && (
                  <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#02F6F7] mr-3"></div>
                    <span className="text-gray-400">加载更多...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
