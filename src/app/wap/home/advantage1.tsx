'use client';

import React from 'react';
import Image from 'next/image';
import advantageIcon1 from '@/assets/images/advantage-icon1.png';

import { useInView } from 'react-intersection-observer';

export default function CustomSwiper() {
  const { ref, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
  });
  return (
    <div ref={ref} className={`flex-1 ${inView ? 'scale-box' : 'scale-box-false'}`}>
      <div className="flex-1 p-8 bg-[#e5f7ff]/10 rounded-lg scale-block">
        <Image className="w-full h-40" src={advantageIcon1} alt="" />
        <div className="self-stretch text-slate-300 text-xl font-semibold">无需搭建复杂环境</div>
        <div className="self-stretch text-slate-400 text-base leading-loose">
          API
          之间由于接口规范、数据格式等诸多因素限制，往往不可组合使用，极大地局限了创作者的发挥空间。与之相反，BizyAir
          模型可自由组合。增加了用户的使用ComfyUI的自由程度和开放度。
        </div>
      </div>
    </div>
  );
}
