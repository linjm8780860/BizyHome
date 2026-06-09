'use client';

import { useEffect, useState } from 'react';
import QuickStartContent from './QuickStartContent';
import WorkflowsContent from './WorkflowsContent';
import { usePathname, useSearchParams } from 'next/navigation';

export default function Workflows() {
  const [showTitle, setShowTitle] = useState(1);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  useEffect(() => {
    const pathParam = searchParams?.get('path');
    const isOfficialParam = searchParams?.get('isOfficial');

    // 规则：
    // - ?path=publicity            -> 展示“工作流” (2)
    // - ?path=publicity&isOfficial=1 -> 展示“官方示例” (1)
    if (pathParam === 'publicity') {
      if (isOfficialParam === '1' || isOfficialParam === 'y') {
        setShowTitle(1);
      } else {
        setShowTitle(2);
      }
      return;
    }

    // 其他路径：维持原有默认展示“工作流”
    setShowTitle(2);
  }, [pathname, searchParams]);
  const titleNav = () => {
    return (
      <div className={`flex items-end gap-2 w-[60px]`}>
        <span
          onClick={() => setShowTitle(2)}
          className={`cursor-pointer transition-all text-[20px]`}
        >
          工作流
        </span>
        {/* <span
          onClick={() => setShowTitle(1)}
          className={`cursor-pointer transition-all ${showTitle === 1 ? 'text-2xl font-bold' : 'text-sm'}`}
        >
          官方示例
        </span> */}
      </div>
    );
  };
  return (
    <div className="h-full">
      <div className={showTitle === 1 ? 'block h-full' : 'hidden'}>
        <QuickStartContent title={titleNav()} />
      </div>
      <div className={showTitle === 2 ? 'block h-full' : 'hidden'}>
        <WorkflowsContent title={titleNav()} />
      </div>
    </div>
  );
}
