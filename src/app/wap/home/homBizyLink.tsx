'use client';

import React from 'react';
import Image from 'next/image';
import bizylink from '@/assets/images/bizylink.webp';

import { useInView } from 'react-intersection-observer';

export default function CustomSwiper() {
  const { ref, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
  });

  return (
    <div
      ref={ref}
      className={`w-full relative overflow-hidden ${inView ? 'animate-fadeIn' : 'opacity-0'}`}
    >
      <Image
        src={bizylink}
        className="w-full h-auto object-contain"
        alt="BizyLink界面"
        width={740}
        height={574}
      />
    </div>
  );
}
