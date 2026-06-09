import { AlertTriangle } from 'lucide-react';
import { useQueueStore, updateUrlAndReload } from '@/store/queueStore';

export default function ErrorPage() {
  const handleSwitchToShareQueue = () => {
    const { setSelection } = useQueueStore.getState();
    const selection = {
      queueType: 'share' as const,
      queueId: undefined,
      autoMode: true,
    };
    setSelection('ONLINE_COMFYUI', selection);
    updateUrlAndReload(selection);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-gradient-to-br from-[#0f111a] via-[#13182b] to-[#0d0f1a] text-slate-100 px-6 text-center">
      <div className="p-3 rounded-full bg-purple-700/20 text-purple-200 border border-purple-700/40">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <div className="text-2xl font-semibold">画布加载失败</div>
      <p className="text-sm text-slate-300 max-w-xl">
        目标地址可能返回 404 或暂时不可用,切换到共享队列后我们会重新尝试加载。
      </p>
      <div className="flex gap-3">
        <button
          onClick={handleSwitchToShareQueue}
          className="px-4 py-2 rounded bg-purple-700 text-white hover:bg-purple-600 transition-colors shadow-lg shadow-purple-900/30"
        >
          切换到共享队列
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
