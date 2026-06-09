'use client';
import Image from 'next/image';
import { useState } from 'react';
import bizyairSlogan from '@/assets/images/bizyair-slogan.png';
import Cookies from 'js-cookie';
export default function MainLogo() {
  const [clickCount, setClickCount] = useState(0);
  const isAbTest = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
    if (newCount % 5 === 0) {
      let envionmentVariables = '';
      if (
        Cookies.get('abtest') &&
        Cookies.get('abtest') === 'bza-849c108f-3d91-4600-ae04-65e6d0bc1345'
      ) {
        envionmentVariables = '🚀 BizyAir 公测版';
      } else {
        envionmentVariables = '🚀 BizyAir 正式版';
      }
      console.log(
        `%c${envionmentVariables}%c `,
        'background:#743aed;color:#fff;padding:6px 12px;border-radius:4px;font-size:32px',
        'color:#9ca3af;font-size:16px'
      );
    }
  };
  return (
    <Image
      className="mx-auto block mt-28 w-[496px] h-[133px]"
      src={bizyairSlogan}
      alt="logo"
      width={496}
      height={40}
      onClick={isAbTest}
    />
  );
}
