'use client';

import React from 'react';
import Image from 'next/image';
import bizyair from '@/assets/images/bizyair.webp';

import { useInView } from 'react-intersection-observer';

export default function CustomSwiper() {
  const { ref, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
  });
  return (
    <div
      style={{
        transformStyle: 'preserve-3d',
        perspective: '1000px',
        position: 'relative',
      }}
    >
      <Image
        ref={ref}
        className="w-[98vw] block transition-all preserve-3d relative mx-auto mt-8 duration-700"
        src={bizyair}
        alt=""
        style={{
          transform: `${inView ? 'scale(1) rotateX(0deg)' : 'scale(0.7) rotateX(40deg)'}`,
        }}
      />
    </div>
  );
}
