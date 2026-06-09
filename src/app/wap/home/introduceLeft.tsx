'use client';

import React from 'react';
import Image from 'next/image';
import modelIcon from '@/assets/images/model-icon.svg';
import advantagePic1 from '@/assets/images/advantage-pic1.png';

import { useInView } from 'react-intersection-observer';

export default function CustomSwiper() {
  const { ref, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
  });

  return (
    <div ref={ref} className={`w-full ${inView ? 'animate-fadeIn' : 'opacity-0'}`}>
      <div className="w-full px-4 py-4 bg-slate-800 rounded-lg shadow-md flex-col justify-start items-start gap-4 flex">
        <div className="self-stretch flex justify-between items-center">
          <div className="text-slate-300 text-xl font-semibold">丰富的功能与模型支持</div>
          <div className="w-12 h-12 relative">
            <Image src={modelIcon} alt="" layout="responsive" />
          </div>
        </div>

        <div className="self-stretch flex-col justify-start items-start gap-4 flex">
          <div className="self-stretch text-slate-400 leading-6">
            在功能和模型支持方面，BizyAir 表现得极为出色。它支持 sd3.5、sdxl、controlnet、flux
            等多种主流模型和节点，用户无需手动搭建复杂的工作流程，就能轻松实现多种创意效果。
          </div>
        </div>

        <Image className="w-full h-44" src={advantagePic1} alt="" />
      </div>
    </div>
  );
}
