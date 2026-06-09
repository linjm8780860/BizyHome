'use client';

import Image from 'next/image';
import bzb from '@/assets/images/bzb.png';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function HandlePage() {
  const mockList = [
    { bz: 1000, money: 10 },
    { bz: 2000, money: 20 },
    { bz: 5000, money: 50 },
    { bz: 10000, money: 100 },
    { bz: 20000, money: 200 },
    { bz: 50000, money: 500 },
    { bz: 100000, money: 1000 },
    { bz: 200000, money: 2000 },
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  // const [isAgreedToTerms, setIsAgreedToTerms] = useState(false);
  const [amount, setAmount] = useState(0);

  const handleAmount = (index: number) => {
    setActiveIndex(index);
    setAmount(mockList[index].money);
  };
  return (
    <div className="mask-bg -mb-24 pb-20 bg-cover bg-bottom ">
      <p className="mt-7 text-center font-bold text-[28px]">Bz币充值</p>
      <div className="w-[1116px] mx-auto">
        <ul className="flex mt-4 flex-wrap">
          {mockList.map((item, index) => (
            <li key={index} className="w-1/4 px-2 py-2 box-border">
              <div
                className={`w-full bg-violet-700/10 cursor-pointer border border-solid border-[#6D28D980] rounded-lg hover:border-3 hover:border-[#7C3AED] hover:shadow-[0_0_20px_0_#7C3AED] ${
                  activeIndex === index ? 'border-[#7C3AED] shadow-[0_0_20px_0_#7C3AED]' : ''
                }`}
                onClick={() => handleAmount(index)}
              >
                <div
                  className={`border-2 transition-all duration-300 border-solid border-violet-700/10 rounded-md ${
                    activeIndex === index ? 'border-[#7C3AED]' : ''
                  } hover:border-[#7C3AED]`}
                >
                  <p className="flex justify-center justify-items-center items-center gap-2 text-[40px] mt-1">
                    <Image src={bzb} width={32} height={32} alt="coin" />
                    <span>
                      {item.bz}
                      <span className="text-xs ml-1">币</span>
                    </span>
                  </p>
                  <div className="h-[2px] w-[150px] bg-gradient-to-r from-transparent via-white/50 to-transparent mx-auto"></div>
                  <p className="text-[#d48806] text-[32px] text-center pb-1">￥{item.money}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-between text-sm">
          <div className="flex items-center gap-2">
            <Checkbox id="terms" />
            <Label htmlFor="terms">确认支付即代表同意本平台</Label>
            <a
              href="https://docs.bizyair.cn/terms/terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-400 cursor-pointer ml-1"
            >
              「充值服务协议 - BizyAir 文档」
            </a>
          </div>
          <span className="text-xs">注：金币有效期为 1 年</span>
        </div>
        <div className="flex justify-end mt-6 py-4 bg-violet-700/10 px-6 rounded-[40px]">
          <div className="flex items-center gap-2">
            <span className="text-xs">实付款</span>
            <span className="tabular-nums text-[#d48806] text-[32px]">¥ {amount}</span>
            <Button className="rounded-[20px] bg-violet-700 text-white px-8 hover:bg-violet-700/85">
              支付
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
