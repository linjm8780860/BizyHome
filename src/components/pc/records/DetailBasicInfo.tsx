import React from 'react';
import {
  CallLogDetail,
  CallType,
  ComfyCallLogDetail,
  ComfyPollResult,
  TrdCallLogDetail,
} from '@/types/callLog';
import {
  formatCostTime,
  getCallLogResourceNameLabel,
  getStatusLabel,
  getStatusStyle,
} from '@/utils/callLogUtils';
import { showSuccessToast } from '@/utils/toast';
import { cn } from '@/lib/utils';
import { HeaderCell, DataCell, UsageCell, SectionTitle } from './DetailShared';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const DETAIL_BASIC_TABLE_NOWRAP = 'whitespace-nowrap';

function comfyRealRunTimeDisplayMs(ms: number | undefined): string {
  if (ms == null || ms <= 0) return '--';
  return formatCostTime(ms);
}

function comfyCostTimesTooltipHasContent(ct: ComfyPollResult['cost_times']): boolean {
  return [
    ct.real_cpu_cost_time,
    ct.real_gpu_cost_time,
    ct.real_bizyair_cost_time,
    ct.inference_cost_time,
    ct.running_cost_time,
  ].some(v => v != null && v > 0);
}

function ComfyCostTimesTooltipBody({ ct }: { ct: ComfyPollResult['cost_times'] }) {
  const dotRow = (label: string, ms?: number) => {
    if (ms == null || ms <= 0) return null;
    return (
      <div key={label} className="flex items-center gap-1">
        <span className="w-2 h-2 bg-green-500 rounded-full shrink-0" />
        <span>
          {label}: {(ms / 1000).toFixed(2)}s
        </span>
      </div>
    );
  };
  const textRow = (label: string, ms?: number) => {
    if (ms == null || ms <= 0) return null;
    return (
      <div key={label}>
        {label}: {formatCostTime(ms)}
      </div>
    );
  };
  return (
    <div className="flex flex-col gap-1.5 text-[12px] leading-snug">
      {dotRow('CPU', ct.real_cpu_cost_time)}
      {dotRow('GPU', ct.real_gpu_cost_time)}
      {dotRow('BizyAir', ct.real_bizyair_cost_time)}
      {textRow('推理耗时', ct.inference_cost_time)}
      {textRow('运行耗时', ct.running_cost_time)}
      {textRow('总耗时', ct.total_cost_time > 0 ? ct.total_cost_time : undefined)}
    </div>
  );
}

function copyRequestId(e: React.MouseEvent, id: string) {
  e.stopPropagation();
  void navigator.clipboard.writeText(id);
  showSuccessToast('已复制', '任务ID 已复制到剪贴板');
}

function RequestIdCell({ requestId, width }: { requestId: string; width: string }) {
  return (
    <div style={{ width }} className="min-w-0">
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className="w-full h-full flex items-center cursor-copy"
              onClick={e => copyRequestId(e, requestId)}
              title="点击复制任务ID"
            >
              <DataCell
                value={requestId}
                width="100%"
                primary
                className={cn(DETAIL_BASIC_TABLE_NOWRAP, 'hover:underline')}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent className="bg-[#1E293B] text-[#F1F5F9] border-[#334155] max-w-[400px] break-all">
            {requestId}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

function LinkedNameCell({ width, value, href }: { width: string; value: string; href?: string }) {
  return (
    <div style={{ width }} className="min-w-0">
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="w-full h-full flex items-center">
              <DataCell
                value={value}
                width="100%"
                className={DETAIL_BASIC_TABLE_NOWRAP}
                href={href}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent className="bg-[#1E293B] text-[#F1F5F9] border-[#334155] max-w-[400px] break-all">
            {value}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

function StatusCell({
  status,
  callType,
  width,
}: {
  status: string;
  callType: CallType;
  width: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-center px-4')} style={{ width }}>
      <div
        className={cn(
          'px-2.5 py-0.5 rounded-[7px] border text-[12px] whitespace-nowrap',
          getStatusStyle(status)
        )}
      >
        {getStatusLabel(status, callType)}
      </div>
    </div>
  );
}

function TrdBasicInfoRows({ detail, callType }: { detail: TrdCallLogDetail; callType: CallType }) {
  const pr = detail.poll_result;
  const resourceLabel = getCallLogResourceNameLabel(callType);

  return (
    <>
      <div className="flex bg-[#1E293B] h-[52px]">
        <HeaderCell label="任务ID" width="280px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label={resourceLabel} width="220px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="调用时间" width="220px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="状态" width="120px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="总耗时" width="120px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="实际转发时间" width="130px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="完成时间" width="190px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="费用(BZ币)" width="180px" className={DETAIL_BASIC_TABLE_NOWRAP} />
      </div>
      <div className="flex h-[52px] bg-transparent border-t border-[#334155]">
        <RequestIdCell requestId={pr.request_id} width="280px" />
        <LinkedNameCell
          width="220px"
          value={detail.endpoint || '--'}
          href={
            detail.trd_api_node_id != null && detail.trd_api_node_id > 0
              ? `/pc/modelzoo/${detail.endpoint || detail.trd_api_node_id}?id=${detail.trd_api_node_id}`
              : undefined
          }
        />
        <DataCell value={pr.created_at} width="220px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <StatusCell status={pr.status} callType={callType} width="120px" />
        <DataCell
          value={formatCostTime(pr.cost_times.total_cost_time)}
          width="120px"
          className={DETAIL_BASIC_TABLE_NOWRAP}
        />
        <DataCell
          value={formatCostTime(pr.cost_times.inference_duration || 0)}
          width="130px"
          className={DETAIL_BASIC_TABLE_NOWRAP}
        />
        <DataCell value={pr.ended_at || '--'} width="190px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <UsageCell
          usage={detail.usage}
          width="180px"
          className={DETAIL_BASIC_TABLE_NOWRAP}
          taskStatus={pr.status}
        />
      </div>
    </>
  );
}

function ComfyBasicInfoRows({
  detail,
  callType,
}: {
  detail: ComfyCallLogDetail;
  callType: CallType;
}) {
  const pr = detail.poll_result;
  const webAppName = detail.web_app_name || '--';
  const realRunDisplay = comfyRealRunTimeDisplayMs(pr.cost_times.real_total_cost_time);
  const showRealRunTooltip = comfyCostTimesTooltipHasContent(pr.cost_times);
  const resourceLabel = getCallLogResourceNameLabel(callType);

  return (
    <>
      <div className="flex bg-[#1E293B] h-[52px]">
        <HeaderCell label="任务ID" width="280px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label={resourceLabel} width="180px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="调用时间" width="220px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="状态" width="100px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="总耗时" width="100px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="实际运行时长" width="140px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="完成时间" width="190px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="运行实例" width="100px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <HeaderCell label="费用(BZ币)" width="160px" className={DETAIL_BASIC_TABLE_NOWRAP} />
      </div>
      <div className="flex h-[52px] bg-transparent border-t border-[#334155]">
        <RequestIdCell requestId={pr.request_id} width="280px" />
        <LinkedNameCell
          width="180px"
          value={webAppName}
          href={
            detail.bizy_model_id != null && detail.bizy_model_id > 0
              ? `/community/app/${detail.bizy_model_id}`
              : undefined
          }
        />
        <DataCell value={pr.created_at} width="220px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <StatusCell status={pr.status} callType={callType} width="100px" />
        <DataCell
          value={formatCostTime(pr.cost_times.total_cost_time)}
          width="100px"
          className={DETAIL_BASIC_TABLE_NOWRAP}
        />
        <div style={{ width: '140px' }} className="min-w-0 flex items-center">
          {showRealRunTooltip ? (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="w-full h-full min-h-[52px] flex items-center cursor-default">
                    <DataCell
                      value={realRunDisplay}
                      width="100%"
                      className={DETAIL_BASIC_TABLE_NOWRAP}
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent className="bg-[#1E293B] text-[#F1F5F9] border-[#334155] max-w-[320px]">
                  <ComfyCostTimesTooltipBody ct={pr.cost_times} />
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <DataCell value={realRunDisplay} width="100%" className={DETAIL_BASIC_TABLE_NOWRAP} />
          )}
        </div>
        <DataCell value={pr.ended_at || '--'} width="190px" className={DETAIL_BASIC_TABLE_NOWRAP} />
        <DataCell
          value={detail.group_name || '--'}
          width="100px"
          className={DETAIL_BASIC_TABLE_NOWRAP}
        />
        <UsageCell
          usage={detail.usage}
          width="160px"
          className={DETAIL_BASIC_TABLE_NOWRAP}
          taskStatus={pr.status}
        />
      </div>
    </>
  );
}

/** 基本信息：统一组件，列名/字段按 callType 区分（与列表页一致） */
export function CallLogBasicInfoSection({
  detail,
  callType,
}: {
  detail: CallLogDetail;
  callType: CallType;
}) {
  return (
    <div className="flex flex-col w-full">
      <SectionTitle title="基本信息" />
      <div className="rounded-[8px] border border-[#334155] overflow-hidden">
        {callType === 'trd_api_record' ? (
          <TrdBasicInfoRows detail={detail as TrdCallLogDetail} callType={callType} />
        ) : (
          <ComfyBasicInfoRows detail={detail as ComfyCallLogDetail} callType={callType} />
        )}
      </div>
    </div>
  );
}
