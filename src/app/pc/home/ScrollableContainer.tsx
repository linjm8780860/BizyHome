'use client';

import { ReactNode, useState } from 'react';
import HomeFoot from '@/components/pc/models/homeFoot';

interface ScrollableContainerProps {
  children: ReactNode;
}

export default function ScrollableContainer({ children }: ScrollableContainerProps) {
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    // console.log(e.currentTarget.scrollTop);
    if (
      e.currentTarget.scrollTop + e.currentTarget.clientHeight >=
      e.currentTarget.scrollHeight - 250
    ) {
      setIsBottom(true);
    } else {
      setIsBottom(false);
    }
  };
  const [isBottom, setIsBottom] = useState(false);
  return (
    <div
      className="pl-4 pr-8 flex-1 scrollbar-custom overflow-y-auto  pb-[480px]"
      onScroll={handleScroll}
    >
      {children}
      <div className={`w-screen absolute bottom-0 left-0 ${isBottom ? 'block' : 'hidden'}`}>
        <HomeFoot />
      </div>
    </div>
  );
}
