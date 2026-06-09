'use client';
import PublishModule from './module';
import { useSearchParams } from 'next/navigation';

export default function PublishPage() {
  const searchParams = useSearchParams();
  const isModel = searchParams?.get('isModel') === 'true';
  const isEdit = searchParams?.get('isEdit') === 'true';
  return <PublishModule isModel={isModel} isEdit={isEdit} />;
}
