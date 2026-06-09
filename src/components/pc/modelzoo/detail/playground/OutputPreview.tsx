'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { TrdApiRecordOutputs, TaskStatus } from '@/services/modelzooService';
import { ImageIcon, FileJson, AlertCircle, Copy, Check, Clock } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { showSuccessToast } from '@/utils/toast';
import OutputGallery from './OutputGallery';
import LoadingSpinner from '@/components/common/ui/LoadingSpinner';

type ViewMode = 'preview' | 'json';

interface OutputPreviewProps {
  taskStatus: TaskStatus | null;
  outputs: TrdApiRecordOutputs | null;
  isRunning: boolean;
  rawTaskData: TaskStatus | null;
  outputsExample: Record<string, string[]>;
}

function buildDefaultJson(outputsExample: Record<string, string[]>): object {
  return {
    request_id: crypto.randomUUID(),
    status: 'Success',
    message: null,
    outputs: outputsExample,
  };
}

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m${s.toString().padStart(2, '0')}s` : `${s}s`;
}

function RunTimer({ executedAt }: { executedAt: string | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!executedAt) return;
    const start = new Date(executedAt).getTime();
    if (isNaN(start)) return;

    const update = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [executedAt]);

  return (
    <span className="flex items-center gap-[4px] text-[14px] text-slate-400">
      <Clock className="w-[14px] h-[14px]" />
      {formatElapsed(elapsed)}
    </span>
  );
}

export default function OutputPreview({
  taskStatus,
  outputs,
  isRunning,
  rawTaskData,
  outputsExample,
}: OutputPreviewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('preview');
  const [copied, setCopied] = useState(false);

  // 运行时自动切回预览
  useEffect(() => {
    if (isRunning) {
      setViewMode('preview');
    }
  }, [isRunning]);

  const jsonData = useMemo(
    () => rawTaskData || buildDefaultJson(outputsExample),
    [rawTaskData, outputsExample]
  );

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
  }, []);

  const handleCopy = useCallback(async () => {
    const text = JSON.stringify(jsonData, null, 2);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    showSuccessToast('复制成功');
    setTimeout(() => setCopied(false), 2000);
  }, [jsonData]);

  const isFailed = taskStatus?.status === 'Failed';

  const hasOutputs =
    outputs &&
    ((outputs.images?.length ?? 0) > 0 ||
      (outputs.texts?.length ?? 0) > 0 ||
      (outputs.videos?.length ?? 0) > 0 ||
      (outputs.audios?.length ?? 0) > 0);

  const renderPreview = () => {
    if (isRunning) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="flex flex-col items-center gap-[8px]">
            <LoadingSpinner size={48} />
            <span className="text-[14px] text-slate-400">
              {taskStatus?.status === 'Queuing' ? '排队中...' : '运行中...'}
            </span>
            {taskStatus?.executed_at && <RunTimer executedAt={taskStatus.executed_at} />}
          </div>
        </div>
      );
    }

    if (isFailed) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="flex flex-col items-center gap-[8px]">
            <AlertCircle className="w-[32px] h-[32px] text-red-400" />
            <span className="text-[14px] text-red-400">{taskStatus.message || '任务运行失败'}</span>
          </div>
        </div>
      );
    }

    if (!hasOutputs) {
      return <div className="h-full flex items-center justify-center"></div>;
    }

    return <OutputGallery outputs={outputs} />;
  };

  return (
    <div className="h-full flex flex-col min-h-0 bg-slate-950 border border-slate-900 rounded-[8px] shadow-lg">
      <div className="flex items-center justify-between px-[24px] pt-[16px] flex-shrink-0">
        <span className="text-[16px] text-slate-100">输出结果</span>
        <div className="flex items-center gap-[4px] bg-slate-900 rounded-[99px] p-[4px]">
          <button
            onClick={() => handleViewModeChange('preview')}
            className={`flex items-center gap-[6px] h-[28px] px-[8px] rounded-[8px] text-[14px] font-semibold transition-colors ${
              viewMode === 'preview'
                ? 'bg-slate-700 text-slate-100'
                : 'bg-slate-900 text-slate-400 hover:text-slate-100'
            }`}
          >
            <ImageIcon className="w-[16px] h-[16px]" />
            预览
          </button>
          <button
            onClick={() => handleViewModeChange('json')}
            className={`flex items-center gap-[6px] h-[28px] px-[8px] rounded-[8px] text-[14px] font-semibold transition-colors ${
              viewMode === 'json'
                ? 'bg-slate-700 text-slate-100'
                : 'bg-slate-900 text-slate-400 hover:text-slate-100'
            }`}
          >
            <FileJson className="w-[16px] h-[16px]" />
            JSON
          </button>
        </div>
      </div>

      <div
        className={`flex-1 min-h-0 px-[24px] pt-[8px] ${
          viewMode === 'preview' ? 'overflow-visible' : 'overflow-hidden'
        }`}
      >
        <div className="h-full rounded-[8px] border border-slate-800">
          {viewMode === 'preview' ? (
            renderPreview()
          ) : (
            <div className="h-full overflow-auto">
              <div className="flex items-center justify-end px-[16px] py-[8px]">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-[4px] px-[8px] py-[4px] rounded-[6px] text-[12px] text-slate-400 hover:text-slate-100 transition-colors"
                >
                  {copied ? (
                    <Check className="w-[14px] h-[14px]" />
                  ) : (
                    <Copy className="w-[14px] h-[14px]" />
                  )}
                  {copied ? '已复制' : '复制'}
                </button>
              </div>
              <SyntaxHighlighter
                language="json"
                style={vscDarkPlus}
                showLineNumbers
                customStyle={{
                  margin: 0,
                  padding: '0 16px 16px',
                  background: 'transparent',
                  fontSize: '13px',
                }}
                codeTagProps={{
                  style: {
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  },
                }}
              >
                {JSON.stringify(jsonData, null, 2)}
              </SyntaxHighlighter>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
