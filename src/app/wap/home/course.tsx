'use client';

import React from 'react';
import Image from 'next/image';
import { useInView } from 'react-intersection-observer';
import { StaticImageData } from 'next/image';

interface CourseProps {
  image: StaticImageData;
  url: string;
  title: string;
  date: string;
}

export default function Course({ image, url, title, date }: CourseProps) {
  const { ref, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
  });

  return (
    <div ref={ref} className={`w-full mt-4 ${inView ? 'scale-box' : 'scale-box-false'}`}>
      <a className="scale-block block" href={url} target="_blank" rel="noopener noreferrer">
        <Image className="w-full h-56" src={image} alt={title} />
        <span className="mt-3 block ellipsis-2 text-slate-300">{title}</span>
        <span className="text-slate-400 mt-3 block">{date}</span>
      </a>
    </div>
  );
}
