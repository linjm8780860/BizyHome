'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NoMoreDataProps {
  className?: string;
  text?: string;
}

export default function NoMoreData({
  className,
  text = '已经到底啦，去发布一个吧',
}: NoMoreDataProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 100, scale: 0.6 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 120,
        damping: 12,
        mass: 1.2,
      }}
      viewport={{ once: false, margin: '0px 0px -50px 0px' }}
      className={cn(
        'w-full py-20 flex justify-center items-center gap-4',
        'text-slate-500 text-sm font-light select-none',
        className
      )}
    >
      <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-gray-800" />
      <span className="tracking-[0.2em]">{text}</span>
      <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-gray-800" />
    </motion.div>
  );
}
