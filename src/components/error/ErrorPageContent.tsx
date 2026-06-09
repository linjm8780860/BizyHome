'use client';

import { AlertTriangle } from 'lucide-react';

interface ErrorPageContentProps {
  error?: Error & { digest?: string };
  errorMessage?: string;
  errorType?: string;
}

/**
 * 统一的错误页面内容组件
 * 被 error.tsx 和 global-error.tsx 共享使用
 */
export default function ErrorPageContent({ error, errorMessage }: ErrorPageContentProps) {
  const displayMessage = errorMessage || (error ? error.message : '发生了一个未知错误');

  const handleGoHome = () => {
    window.location.href = '/';
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-gradient-to-br from-[#0f111a] via-[#13182b] to-[#0d0f1a] text-slate-100 px-6 text-center">
      <div className="p-3 rounded-full bg-purple-700/20 text-purple-200 border border-purple-700/40">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <div className="text-2xl font-semibold">应用遇到了问题</div>
      <p className="text-sm text-slate-300 max-w-xl">
        {displayMessage || '抱歉，应用遇到了一个错误，请尝试刷新页面或返回首页'}
      </p>

      {/* 开发环境下显示详细错误信息 */}
      {/* {process.env.NODE_ENV === 'development' && (
        <div className="mt-2 p-3 bg-slate-900/50 border border-purple-700/20 rounded-lg text-left max-w-xl">
          {error ? (
            <>
              <p className="text-xs text-purple-400 font-mono mb-1">开发模式 - 错误详情:</p>
              <pre className="text-xs text-slate-300 overflow-auto max-h-40">
                {error.stack || error.message || '无详细信息'}
              </pre>
              {error.digest && (
                <p className="text-xs text-slate-500 mt-2">Digest: {error.digest}</p>
              )}
            </>
          ) : errorType ? (
            <>
              <p className="text-xs text-purple-400 font-mono mb-1">开发模式 - 错误类型:</p>
              <p className="text-xs text-slate-300">{errorType}</p>
            </>
          ) : null}
        </div>
      )} */}

      <div className="flex gap-3">
        <button
          onClick={handleGoHome}
          className="px-4 py-2 rounded border border-purple-700/60 text-slate-100 hover:bg-purple-700/20 transition-colors"
        >
          返回首页
        </button>
        <button
          onClick={handleRefresh}
          className="px-4 py-2 rounded border border-purple-700/60 text-slate-100 hover:bg-purple-700/20 transition-colors"
        >
          刷新页面
        </button>
      </div>
    </div>
  );
}
