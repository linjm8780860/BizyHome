import CallLogList from '@/components/pc/records/CallLogList';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: '我的调用记录 | BizyAir',
};

export default function RecordsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[rgba(2,6,23,1)]" aria-hidden />}>
      <CallLogList />
    </Suspense>
  );
}
