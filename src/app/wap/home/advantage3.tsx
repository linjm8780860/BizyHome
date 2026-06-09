'use client';

import React from 'react';
import Image from 'next/image';
import advantageIcon3 from '@/assets/images/advantage-icon3.png';

import { useInView } from 'react-intersection-observer';

export default function CustomSwiper() {
  const { ref, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
  });
  return (
    <div ref={ref} className={`flex-1  ${inView ? 'scale-box' : 'scale-box-false'}`}>
      <div className="flex-1 p-8 bg-[#eff2ff]/10 rounded-lg border border-white/10 scale-block">
        <Image className="w-full h-40" src={advantageIcon3} alt="" />
        <div className="self-stretch text-slate-300 text-xl font-semibold">一站式解决方案</div>
        <div className="self-stretch text-slate-400 text-base leading-loose">
          不仅仅是提供接口，还集成了一系列的功能和资源，如预加载的模型、工作流等，是一个综合性的解决方案，而
          API 通常只是提供了基本的接口，需要用户自己去整合和开发更多的功能。
        </div>
      </div>
    </div>
  );
}
