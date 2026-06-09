'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import {
  modelzooService,
  ModelDetail,
  TrdApiRecordOutputs,
  TaskStatus,
  isTerminalStatus,
  parseOutputs,
} from '@/services/modelzooService';
import { getProcessedImageUrl } from '@/utils/utils';
import { vConfirm } from '@/components/vConfirm';
import DetailHeader from './DetailHeader';
import DetailTabs from './DetailTabs';
import PlaygroundTab from './playground/PlaygroundTab';
import ApiDocsTab from './apidoc/ApiDocsTab';
import PriceTab from './PriceTab';
import DetailSkeleton from './DetailSkeleton';

type DetailTab = 'playground' | 'docs' | 'price';

function normalizeDetailTab(value: string | null): DetailTab {
  if (value === 'docs' || value === 'price') return value;
  return 'playground';
}

export default function ModelApiDetail({ params }: { params: Promise<{ endpoint: string[] }> }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [endpointPath, setEndpointPath] = useState<string>('');
  const [detail, setDetail] = useState<ModelDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DetailTab>(() =>
    normalizeDetailTab(searchParams.get('tab'))
  );

  // 任务状态
  const [taskStatus, setTaskStatus] = useState<TaskStatus | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 当前输出结果
  const [currentOutputs, setCurrentOutputs] = useState<TrdApiRecordOutputs | null>(null);

  // JSON模式原始数据
  const [rawTaskData, setRawTaskData] = useState<TaskStatus | null>(null);

  useEffect(() => {
    params.then(p => {
      if (p.endpoint) {
        const segments = p.endpoint.map(decodeURIComponent);
        // 防止路径遍历：拦截 .. 和空 segment，这两个是唯一能逃逸出 /modelzoo/ 命名空间的向量
        const isTraversal = segments.some(s => s === '..' || s === '.' || s.length === 0);
        if (isTraversal) {
          console.warn('Path traversal detected in endpoint:', segments);
          setEndpointPath('');
        } else {
          setEndpointPath(segments.join('/'));
        }
      }
    });
  }, [params]);

  useEffect(() => {
    if (!endpointPath) return;

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await modelzooService.getDetail(endpointPath);
        setDetail(res.data);
        setCurrentOutputs(parseOutputs(res.data.outputs_example || null));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [endpointPath]);

  useEffect(() => {
    const nextTab = normalizeDetailTab(searchParams.get('tab'));
    setActiveTab(prev => (prev === nextTab ? prev : nextTab));
  }, [searchParams]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (requestId: string) => {
      stopPolling();
      pollTimerRef.current = setInterval(() => {
        modelzooService
          .pollTask(requestId)
          .then(res => {
            const status = res.data;
            setTaskStatus(status);
            setRawTaskData(status);
            if (isTerminalStatus(status.status)) {
              stopPolling();
              setIsRunning(false);
              if (status.outputs) {
                setCurrentOutputs(parseOutputs(status.outputs));
              }
            }
          })
          .catch(err => {
            console.error(err);
            stopPolling();
            setIsRunning(false);
          });
      }, 2000);
    },
    [stopPolling]
  );

  const handleRunTask = useCallback(
    async (formValues: Record<string, any>) => {
      if (!detail || isRunning) return;
      setIsRunning(true);
      setTaskStatus(null);
      setRawTaskData(null);
      const status: TaskStatus = {
        request_id: '',
        status: 'queuing',
        message: null,
        created_at: '',
        executed_at: '',
        ended_at: null,
        outputs: null,
        cost_times: null,
      };
      setTaskStatus(status);

      const res = await modelzooService.createTask(detail.endpoint, formValues).catch(err => {
        console.error(err);
        setIsRunning(false);
        setTaskStatus(null);
        return null;
      });
      if (res?.data?.request_id) {
        startPolling(res.data.request_id);
      } else {
        // 请求未成功，重置运行状态
        setIsRunning(false);
        setTaskStatus(null);
      }
    },
    [detail, isRunning, startPolling]
  );

  const handleResetTask = useCallback(() => {
    stopPolling();
    setIsRunning(false);
    setTaskStatus(null);
    setRawTaskData(null);
    if (detail?.outputs_example) {
      setCurrentOutputs(parseOutputs(detail.outputs_example));
    }
  }, [detail, stopPolling]);

  // 组件卸载时清理轮询 interval，防止 SPA 导航后继续轮询
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  // 关闭/刷新页面时弹出确认
  useEffect(() => {
    if (!isRunning) return;
    const handler = (_e: BeforeUnloadEvent) => {
      _e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isRunning]);

  const confirmLeave = useCallback(async (): Promise<boolean> => {
    if (!isRunning) return true;
    const result = await vConfirm(
      '任务正在运行中，离开后任务会中断，产生的费用不会退还，是否继续？',
      {
        confirmText: '继续离开',
        cancelText: '留在页面',
      }
    );
    return result === true;
  }, [isRunning]);

  const handleBack = useCallback(async () => {
    if (!(await confirmLeave())) return;
    router.push('/pc/modelzoo');
  }, [router, confirmLeave]);

  const handleSwitchModel = useCallback(
    async (newEndpoint: string) => {
      if (newEndpoint !== endpointPath) {
        if (!(await confirmLeave())) return;
        const query = searchParams.toString();
        router.push(`/pc/modelzoo/${newEndpoint}${query ? `?${query}` : ''}`);
      }
    },
    [endpointPath, router, confirmLeave, searchParams]
  );

  const handleTabChange = useCallback(
    (nextTab: DetailTab) => {
      setActiveTab(nextTab);

      const nextParams = new URLSearchParams(searchParams.toString());
      if (nextTab === 'playground') {
        nextParams.delete('tab');
      } else {
        nextParams.set('tab', nextTab);
      }

      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  if (loading) {
    return <DetailSkeleton />;
  }

  if (!detail) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400">未找到模型信息</div>
    );
  }

  return (
    <div className="pr-[48px] pl-[48px]">
      <div className="relative overflow-x-hidden -mx-[48px] px-[48px]">
        <div className="absolute inset-0 z-0">
          <Image
            src={getProcessedImageUrl(
              detail.background_url?.trim() ||
                'https://bizyair-dev.oss-cn-shanghai.aliyuncs.com/inputs/20260509/OGxyaObisSXAVP6LkeZwTIKTI3DmIGxd.png',
              'banner'
            )}
            className=" w-full object-cover object-center brightness-50 opacity-50"
            alt=""
            fill
          />
        </div>
        <div
          className="absolute inset-0 z-[1] pointer-events-none "
          style={{
            background:
              'linear-gradient(180deg, rgba(2, 6, 23, 0) 10%, rgba(2, 6, 23, 0.1) 50%, rgba(2, 6, 23, 0.6) 75%, #020617 100%)',
          }}
          aria-hidden
        />
        <div className="relative z-10">
          <DetailHeader detail={detail} onBack={handleBack} onSwitchModel={handleSwitchModel} />

          <div className="sticky top-0 z-20 rounded-b-[28px] bg-transparent">
            <DetailTabs
              activeTab={activeTab}
              onTabChange={handleTabChange}
              recordsEndpoint={detail.endpoint}
              className="px-[24px]"
            />
          </div>
        </div>
      </div>

      <div className="w-full mt-[16px]">
        {detail.input_params && (
          <div className={activeTab === 'playground' ? 'block' : 'hidden'}>
            <PlaygroundTab
              detail={detail}
              inputParams={detail.input_params}
              isRunning={isRunning}
              taskStatus={taskStatus}
              currentOutputs={currentOutputs}
              rawTaskData={rawTaskData}
              outputsExample={detail.outputs_example}
              onRun={handleRunTask}
              onReset={handleResetTask}
              onViewPrice={() => setActiveTab('price')}
            />
          </div>
        )}
        {activeTab === 'docs' && <ApiDocsTab detail={detail} />}
        {activeTab === 'price' && <PriceTab endpoint={detail.endpoint} />}
      </div>
    </div>
  );
}
