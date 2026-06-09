'use client';

import React, { useState, useEffect } from 'react';
import { clientFetch } from '@/utils/clientFetch';
import { useRouter } from 'next/navigation';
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
  id: string | number;
  coupon_template_id?: string;
  template: CouponTemplate;
  status: number; // 1(未使用), 2(已使用), 3(已过期)
  claimed_at?: string;
  used_at?: string;
  expire_time?: string;
}

export default function CouponCenter() {
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<number>(1); // 默认显示未使用
  const pageSize = 10;
  const router = useRouter();

  const {
    items: userCoupons,
    loading: listLoading,
    loadingMore,
    reload,
  } = useInfiniteScroll<UserCoupon>({
    pageSize,
    loadPage: async () => {
      const response = await clientFetch(`/y/v1/coupon/users`);
      if (response.code === 20000) {
        const bucket = response.data?.coupons?.[String(statusFilter)] || {};
        const list = bucket.list || [];
        const total = typeof bucket.total === 'number' ? bucket.total : list.length || 0;
        return {
          items: list,
          total,
          hasMore: false,
        };
      }
      return { items: [], total: 0, hasMore: false };
    },
    getItemId: uc => uc.id,
  });

  // 切换状态，仅更新筛选值
  const handleStatusChange = (status: number) => {
    setStatusFilter(status);
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await reload();
      setLoading(false);
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 监听状态变更，触发重新加载，避免闭包导致用到旧的 status
  useEffect(() => {
    const run = async () => {
      setLoading(true);
      await reload();
      setLoading(false);
    };
    run();
  }, [statusFilter, reload]);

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
                className="w-[105px] h-[36px] rounded-full flex justify-center items-center transition-all text-[#F1F5F9] hover:text-white"
              >
                <span className="font-alibaba text-[14px] font-bold tracking-[0.6px]">
                  领券中心
                </span>
              </Link>
              <Link
                href="/pc/coupon-center"
                className="w-[120px] h-[36px] rounded-full flex justify-center items-center transition-all ml-1 bg-[#6E29F6] shadow-[0_0_12px_rgba(110,41,246,0.5)] text-[#F1F5F9]"
              >
                <span className="font-alibaba text-[14px] font-bold tracking-[0.6px]">
                  我的优惠券
                </span>
              </Link>
            </div>
          </div>

          {/* Page Title */}
          <div className="mt-[32px] flex flex-col items-center">
            <h2 className="font-alibaba text-[24px]  text-[#F1F5F9] leading-none font-bold">
              我的优惠券
            </h2>
            <p className="font-alibaba text-[16px] text-[#E6D9FF] opacity-80 tracking-[0.45px] mt-[16px] leading-none">
              精选优惠券，立即享优惠
            </p>
          </div>

          {/* 内容区域 */}
          <div className="w-full mt-[44px]">
            <div className="mb-[36px] flex justify-start gap-[16px]">
              {[
                { id: 1, label: '未使用' },
                { id: 2, label: '已使用' },
                { id: 3, label: '已过期' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => handleStatusChange(tab.id)}
                  className="flex flex-col items-center justify-center w-[68px]"
                >
                  <div
                    className={`text-[16px] font-roboto leading-[24px] transition-colors ${statusFilter === tab.id ? 'text-white' : 'text-[#94A3B8]'}`}
                  >
                    {tab.label}
                  </div>
                  <div
                    className={`w-full h-[2px] rounded-full mt-1 transition-colors ${statusFilter === tab.id ? 'bg-[#6E29F6]' : 'bg-transparent'}`}
                  />
                </button>
              ))}
            </div>

            {/* 列表/加载状态 */}
            {loading || listLoading ? (
              <div className="flex justify-center items-center h-60">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#02F6F7] mr-2"></div>
                <span className="text-gray-300">加载中...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {userCoupons.length === 0 ? (
                  <div className="w-full flex flex-col items-center justify-center py-[80px]">
                    <Image
                      src={notFoundImg}
                      className="w-[140px] h-[96px]"
                      alt="no data"
                      unoptimized
                    />
                    <div className="mt-[18px] font-['PingFang_SC'] text-[14px] text-[rgba(148,163,184,1)] font-semibold">
                      暂无数据
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex justify-start">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-x-[16px] gap-y-[20px] w-full">
                      {userCoupons.map(userCoupon => {
                        const { template } = userCoupon;
                        const isUsed = userCoupon.status === 2;
                        const isExpired = userCoupon.status === 3;
                        const isDisabled = isUsed || isExpired;
                        const bgImage = isDisabled ? couponDisabledBg : couponAvailableBg;
                        const titleColor = isDisabled ? 'text-[#94A3B8]' : 'text-white';
                        const subtitleColor = isDisabled ? 'text-[#94A3B8]' : 'text-[#02F6F7]';

                        return (
                          <div
                            key={userCoupon.id}
                            className="relative w-full max-w-[389px] h-[96px] flex items-center shrink-0"
                            style={{
                              backgroundImage: `url(${bgImage.src})`,
                              backgroundSize: '100% 100%',
                            }}
                          >
                            <div className="w-[143px] flex flex-col items-center justify-center pt-[2px]">
                              <div className="flex items-baseline gap-[2px]">
                                {template.type === 'FIXED' && (
                                  <span
                                    className={`text-[16px] font-pingfang font-normal leading-none ${titleColor}`}
                                  >
                                    ¥
                                  </span>
                                )}
                                <span
                                  className={`text-[28px] font-bold font-sf-pro leading-none ${titleColor}`}
                                >
                                  {template.type === 'FIXED'
                                    ? template.value / 100
                                    : Math.round(template.value * 10)}
                                </span>
                                {template.type === 'PERCENTAGE' && (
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
                                {template.validity_type === 'DAYS_AFTER_RECEIVE'
                                  ? `领取后${template.validity_period || 7}天有效`
                                  : `领取后7天有效`}
                              </div>
                            </div>

                            <div className="flex-1 flex flex-col items-start justify-center ml-[2px]">
                              <div
                                className={`text-[14px] font-semibold leading-none mb-[8px] truncate max-w-[120px] ${titleColor}`}
                                title={template.name}
                              >
                                {template.name}
                              </div>
                              <div
                                className={`text-[14px] font-normal leading-none truncate max-w-[120px] ${subtitleColor}`}
                              >
                                {template.min_amount && template.min_amount > 0
                                  ? `满¥${(template.min_amount / 100).toFixed(2)}可用`
                                  : '无门槛'}
                              </div>
                            </div>

                            <div className="w-[115px] flex items-center justify-end pr-[29px]">
                              {!isDisabled ? (
                                <button
                                  onClick={() => router.push(`/user/topup`)}
                                  className="w-[81px] h-[30px] rounded-full flex items-center justify-center text-[12px] tracking-[0.22px] font-pingfang bg-[#6E29F6] text-white hover:bg-[#5A20C7] transition-all"
                                >
                                  立即使用
                                </button>
                              ) : (
                                <div className="w-[69px] h-[30px] rounded-full flex items-center justify-center text-[12px] tracking-[0.22px] font-pingfang bg-[#1E293B] text-[#94A3B8]">
                                  {isUsed ? '已使用' : '已过期'}
                                </div>
                              )}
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
