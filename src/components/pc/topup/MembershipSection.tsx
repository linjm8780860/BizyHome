'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import checkCircle from '@/assets/images/user_level/checkCircle.svg';
import vipProductIcon from '@/assets/images/user_level/vipProductIcon.svg';
import { highlightNumbers } from '@/utils/reactUtils';
import { formatYuanNoFenFromCents } from '@/lib/utils';

import MembershipBenefitsTable from './MembershipBenefitsTable';

interface MembershipSectionProps {
  products: any[];
  activeIndex: number;
  onSelect: (index: number) => void;
  selectedCoupon: any;
  onOpenCouponModal: () => void;
  getFinalPrice: () => number;
  onBuy: () => void;
  getCurrentProduct: () => any;
  isPreChecking: boolean;
  benefitsCompareData: any; // 新增：权益对比数据
}

export default function MembershipSection({
  products,
  activeIndex,
  onSelect,
  selectedCoupon,
  onOpenCouponModal,
  onBuy,
  getCurrentProduct,
  isPreChecking,
  benefitsCompareData,
}: MembershipSectionProps) {
  const router = useRouter();

  // 定义分类规则
  const categoryConfig = [
    { key: '1month', label: '单月会员', amount: 1, unit: 'month' },
    { key: '3month', label: '季度会员', amount: 3, unit: 'month' },
    { key: '12month', label: '年度会员', amount: 12, unit: 'month' },
  ];

  // 对产品进行分类
  const categorizedProducts = React.useMemo(() => {
    const groups: Record<string, any[]> = {};

    products.forEach((product, index) => {
      // 查找匹配的分类
      const config = categoryConfig.find(
        c => product.period_amount === c.amount && product.period_unit === c.unit
      );

      // 如果没匹配到，可以根据 unit 和 amount 生成一个动态 key，或者归类到 "其他"
      const key = config ? config.key : `${product.period_amount}${product.period_unit}`;

      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push({ ...product, originalIndex: index });
    });

    return groups;
  }, [products]);

  // 可用的分类列表
  const availableCategories = React.useMemo(() => {
    // 优先按照 config 的顺序排列，如果没有在 config 中但在数据中存在的也加进来
    const existingKeys = Object.keys(categorizedProducts);
    const sortedCategories = categoryConfig
      .filter(c => existingKeys.includes(c.key))
      .map(c => ({ key: c.key, label: c.label }));

    const otherKeys = existingKeys.filter(k => !categoryConfig.find(c => c.key === k));
    otherKeys.forEach(k => {
      sortedCategories.push({ key: k, label: k }); // 默认显示 key 字符串
    });

    return sortedCategories;
  }, [categorizedProducts]);

  // 内部状态，记录当前展示的分类
  const [activeCategory, setActiveCategory] = React.useState(availableCategories[0]?.key || '');

  // 确保初始 activeCategory 正确
  React.useEffect(() => {
    if (!activeCategory && availableCategories.length > 0) {
      setActiveCategory(availableCategories[0].key);
    }
  }, [availableCategories]);

  // 当外部选中的 index 变化时，同步更新 activeCategory
  React.useEffect(() => {
    const selectedProduct = products[activeIndex];
    if (selectedProduct) {
      const config = categoryConfig.find(
        c => selectedProduct.period_amount === c.amount && selectedProduct.period_unit === c.unit
      );
      const key = config
        ? config.key
        : `${selectedProduct.period_amount}${selectedProduct.period_unit}`;
      if (key !== activeCategory && categorizedProducts[key]) {
        setActiveCategory(key);
      }
    }
  }, [activeIndex, products, categorizedProducts]);

  // 处理分类切换
  const handleCategoryChange = (key: string) => {
    setActiveCategory(key);
    // 切换分类时默认选中该分类下的第一个产品
    const firstProductInGroup = categorizedProducts[key]?.[0];
    if (firstProductInGroup) {
      onSelect(firstProductInGroup.originalIndex);
    }
  };

  const currentGroupProducts = categorizedProducts[activeCategory] || [];

  // 过滤权益对比数据，只显示当前分类的列
  const filteredBenefitsData = React.useMemo(() => {
    if (!benefitsCompareData || !benefitsCompareData.benefits) return null;

    // 基于user_level匹配：免费版(user_level=1)始终保留，加上当前分组产品对应的user_level
    const userLevelsToKeep = [1, ...currentGroupProducts.map(p => p.value)];

    return {
      ...benefitsCompareData,
      benefits: benefitsCompareData.benefits.map((benefit: any) => ({
        ...benefit,
        contents: benefit.contents.filter((c: any) => userLevelsToKeep.includes(c.user_level)),
      })),
    };
  }, [benefitsCompareData, currentGroupProducts]);

  return (
    <>
      {/* 分类切换 Tab */}
      <div className="w-full flex justify-center mb-8">
        <div className="flex items-center gap-2 p-1.5 bg-[#1E293B] rounded-[26px]">
          {availableCategories.map(cat => (
            <button
              key={cat.key}
              onClick={() => handleCategoryChange(cat.key)}
              className={`
                px-6 py-2.5 rounded-[22px] text-sm font-medium transition-all duration-200
                ${
                  activeCategory === cat.key
                    ? 'bg-[#6E29F6] text-white shadow-lg'
                    : 'text-gray-400 hover:text-white'
                }
              `}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-6 w-full pb-4">
        {/* 免费版卡片 始终显示在第一位 (或者可以只在单月显示，根据视觉定) */}
        <div className="w-[340px] flex-shrink-0">
          <div className="bg-slate-800/50 border border-slate-600 p-6 rounded-[20px] h-[330px]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white">免费版</h3>
            </div>
            <div className="text-sm text-gray-300 mb-4 line-clamp-2 min-h-[2.5rem]">
              免费使用，高质量的设计体验
            </div>
            <div className="mb-4">
              <div className="text-3xl font-bold text-white">¥ 0</div>
            </div>
            <div className="w-full h-px my-6 bg-gradient-to-r from-transparent via-white to-transparent" />
            <div className="flex items-start gap-2 mb-2">
              <Image
                src={checkCircle}
                width={20}
                height={20}
                alt="check"
                className="flex-shrink-0 mt-0.5"
              />
              <div className="text-base font-medium text-white">
                {highlightNumbers('每月可获得30000银币')}
              </div>
            </div>
            <div className="flex items-start gap-2 mt-3">
              <Image
                src={checkCircle}
                width={20}
                height={20}
                alt="check"
                className="flex-shrink-0 mt-0.5"
              />
              <div className="text-sm text-gray-400">约可生成1000张图片或80个标准视频</div>
            </div>
          </div>
        </div>

        {currentGroupProducts.map(item => (
          <div key={item.id} className="w-[340px] flex-shrink-0">
            <div
              className={`relative p-6 cursor-pointer transition-all duration-300 overflow-hidden h-[330px] rounded-[20px] ${
                activeIndex === item.originalIndex
                  ? 'shadow-[0_0_20px_rgba(139,92,246,0.6)]'
                  : 'border-[3px] border-violet-400/30 hover:border-[#6E29F6]'
              }`}
              style={{
                backgroundColor: activeIndex === item.originalIndex ? '#5d25be' : '#100a3e',
              }}
              onClick={() => onSelect(item.originalIndex)}
            >
              {item.discount_tag && (
                <div className="absolute top-0 right-0 pointer-events-none">
                  <div
                    className="absolute top-0 right-0"
                    style={{
                      width: 0,
                      height: 0,
                      borderStyle: 'solid',
                      borderWidth: '0 80px 80px 0',
                      borderColor: 'transparent #DC2626 transparent transparent',
                    }}
                  />
                  <div
                    className="absolute text-white text-xs font-medium whitespace-nowrap"
                    style={{
                      top: '18px',
                      right: '8px',
                      transform: 'rotate(45deg)',
                      transformOrigin: 'center',
                    }}
                  >
                    {item.discount_tag}
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 mb-4">
                <Image src={vipProductIcon} width={32} height={32} alt="VIP" />
                <h3 className="text-xl font-semibold text-white">{item.name}</h3>
              </div>
              <div className="text-sm text-violet-200 mb-4 line-clamp-2 min-h-[2.5rem]">
                {item.slogan || ''}
              </div>
              <div className="mb-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-white">
                    ¥ {formatYuanNoFenFromCents(item.price)}
                  </span>
                  {item.original_price !== item.price && (
                    <span className="text-sm text-violet-200 line-through">
                      ¥ {formatYuanNoFenFromCents(item.original_price)}
                    </span>
                  )}
                </div>
              </div>
              <div className="w-full h-px my-6 bg-gradient-to-r from-transparent via-white to-transparent" />
              {item.benefits_desc && (
                <div className="flex items-start gap-2 mb-2">
                  <Image
                    src={checkCircle}
                    width={20}
                    height={20}
                    alt="check"
                    className="flex-shrink-0 mt-0.5"
                  />
                  <div className="text-base font-medium text-white">
                    {highlightNumbers(item.benefits_desc)}
                  </div>
                </div>
              )}
              {item.sub_benefits_desc && (
                <div className="flex items-start gap-2 mt-3">
                  <Image
                    src={checkCircle}
                    width={20}
                    height={20}
                    alt="check"
                    className="flex-shrink-0 mt-0.5"
                  />
                  <div className="text-sm text-violet-200">{item.sub_benefits_desc}</div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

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

          <div
            className="flex justify-end py-4 px-6 rounded-[10px]"
            style={{ backgroundColor: '#16082c' }}
          >
            <div className="flex items-center gap-4">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-gray-400">实付款：</span>
                <span className="text-[#d48806] text-[32px] font-bold">
                  ¥&nbsp;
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
                disabled={isPreChecking}
                onClick={onBuy}
              >
                {isPreChecking ? (
                  <span className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                    检查中...
                  </span>
                ) : (
                  '立即购买'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* 会员权益对比表格 */}
      {filteredBenefitsData && (
        <MembershipBenefitsTable
          data={filteredBenefitsData}
          selectedUserLevel={getCurrentProduct()?.value}
        />
      )}
    </>
  );
}
