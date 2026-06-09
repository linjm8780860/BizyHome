'use client';

import React from 'react';
import Image from 'next/image';
import advantagePic2 from '@/assets/images/advantage-pic2.png';
import advantageTitle2 from '@/assets/images/advantage-title2.png';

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
          <div className="text-slate-300 text-xl font-semibold">常用设计软件之间的互联</div>
          <div className="w-12 h-12 relative flex items-center justify-center">
            <Image src={advantageTitle2} alt="" className="w-12" />
          </div>
        </div>

        <div className="self-stretch flex-col justify-start items-start gap-4 flex">
          <div className="self-stretch text-slate-400 leading-6">
            在Photoshop，Krita，Blender中可以使用BizyAir算力，调用Flux,SD3.5等，达到既开即用。
          </div>
        </div>
        <Image className="w-72 h-52 mx-auto" src={advantagePic2} alt="" />
      </div>
    </div>
  );
}
