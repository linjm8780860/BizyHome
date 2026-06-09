import CallLogDetailComponent from '@/components/pc/records/CallLogDetail';
import { CallType } from '@/types/callLog';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '调用记录详情 | BizyAir',
};

interface Props {
  params: Promise<{
    requestId: string;
  }>;
  searchParams: Promise<{ type?: string | string[] }>;
}

function parseCallTypeParam(raw: string | string[] | undefined): CallType {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (s === 'comfy_task' || s === 'trd_api_record') return s;
  return 'trd_api_record';
}

export default async function RecordDetailPage({ params, searchParams }: Props) {
  const { requestId } = await params;
  const sp = await searchParams;
  const callType = parseCallTypeParam(sp?.type);
  return <CallLogDetailComponent requestId={requestId} callType={callType} />;
}
